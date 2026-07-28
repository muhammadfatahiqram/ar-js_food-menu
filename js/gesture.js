/* global AFRAME, THREE */

// --------------------------------------------------
// 1. DETEKTOR SENTUHAN (Gesture Detector)
// Tidak ada perubahan di sini, ini sudah bagus.
// --------------------------------------------------
AFRAME.registerComponent("gesture-detector", {
  schema: { element: { default: "" } },
  init: function() {
    this.targetElement = this.data.element && document.querySelector(this.data.element);
    if (!this.targetElement) { this.targetElement = this.el; }
    this.internalState = { previousState: null };
    this.emitGestureEvent = this.emitGestureEvent.bind(this);
    this.targetElement.addEventListener("touchstart", this.emitGestureEvent);
    this.targetElement.addEventListener("touchend", this.emitGestureEvent);
    this.targetElement.addEventListener("touchmove", this.emitGestureEvent);
  },
  remove: function() {
    this.targetElement.removeEventListener("touchstart", this.emitGestureEvent);
    this.targetElement.removeEventListener("touchend", this.emitGestureEvent);
    this.targetElement.removeEventListener("touchmove", this.emitGestureEvent);
  },
  emitGestureEvent: function(event) {
    const currentState = this.getTouchState(event);
    const previousState = this.internalState.previousState;
    const gestureContinues = previousState && currentState && currentState.touchCount == previousState.touchCount;
    const gestureEnded = previousState && !gestureContinues;
    const gestureStarted = currentState && !gestureContinues;

    if (gestureEnded) {
      const eventName = this.getEventPrefix(previousState.touchCount) + "fingerend";
      this.el.emit(eventName, previousState);
      this.internalState.previousState = null;
    }
    if (gestureStarted) {
      currentState.startTime = performance.now();
      currentState.startPosition = currentState.position;
      currentState.startSpread = currentState.spread;
      const eventName = this.getEventPrefix(currentState.touchCount) + "fingerstart";
      this.el.emit(eventName, currentState);
      this.internalState.previousState = currentState;
    }
    if (gestureContinues) {
      const eventElapsed = performance.now() - previousState.startTime;
      const eventName = this.getEventPrefix(currentState.touchCount) + "fingermove";
      const eventDetail = {
        positionChange: {
          x: currentState.position.x - previousState.position.x,
          y: currentState.position.y - previousState.position.y
        },
        spreadChange: currentState.spread - previousState.spread,
        startSpread: currentState.startSpread,
        position: currentState.position,
        spread: currentState.spread
      };
      this.el.emit(eventName, eventDetail);
      this.internalState.previousState = currentState;
    }
  },
  getTouchState: function(event) {
    if (event.touches.length === 0) { return null; }
    const touchList = [];
    for (let i = 0; i < event.touches.length; i++) { touchList.push(event.touches[i]); }
    const touchState = { touchCount: touchList.length };
    const centerPositionRawX = touchList.reduce((sum, touch) => sum + touch.clientX, 0) / touchList.length;
    const centerPositionRawY = touchList.reduce((sum, touch) => sum + touch.clientY, 0) / touchList.length;
    touchState.position = { x: centerPositionRawX, y: centerPositionRawY };
    if (touchList.length >= 2) {
      const spread = Math.abs(touchList[0].clientX - touchList[1].clientX) + Math.abs(touchList[0].clientY - touchList[1].clientY);
      touchState.spread = spread;
    }
    return touchState;
  },
  getEventPrefix: function(touchCount) {
    const numberNames = ["one", "two", "three", "many"];
    return numberNames[Math.min(touchCount, 4) - 1];
  }
});

// --------------------------------------------------
// 2. PENGENDALI MODEL (HANDLER) - REVISI ANTI-HILANG
// --------------------------------------------------
AFRAME.registerComponent("gesture-handler", {
  schema: {
    enabled: { default: true },
    rotationFactor: { default: 5 },
    minScale: { default: 0.5 }, // PENJAGA: Ukuran minimal (tidak boleh 0)
    maxScale: { default: 15 },  // PENJAGA: Ukuran maksimal
  },
  init: function() {
    this.handleScale = this.handleScale.bind(this);
    this.handleRotation = this.handleRotation.bind(this);
    this.isVisible = false;

    this.el.sceneEl.addEventListener("markerFound", (e) => { this.isVisible = true; });
    this.el.sceneEl.addEventListener("markerLost", (e) => { this.isVisible = false; });
  },
  update: function() {
    if (this.data.enabled) {
      this.el.sceneEl.addEventListener("onefingermove", this.handleRotation);
      this.el.sceneEl.addEventListener("twofingermove", this.handleScale);
    } else {
      this.el.sceneEl.removeEventListener("onefingermove", this.handleRotation);
      this.el.sceneEl.removeEventListener("twofingermove", this.handleScale);
    }
  },
  remove: function() {
    this.el.sceneEl.removeEventListener("onefingermove", this.handleRotation);
    this.el.sceneEl.removeEventListener("twofingermove", this.handleScale);
  },
  
  // LOGIKA ROTASI (Sama seperti yang sudah Anda suka)
  handleRotation: function(event) {
    if (this.isVisible) {
      this.el.object3D.rotation.y += event.detail.positionChange.x * this.data.rotationFactor * 0.005;
      this.el.object3D.rotation.x += event.detail.positionChange.y * this.data.rotationFactor * 0.005;
    }
  },

  // LOGIKA ZOOM BARU (LEBIH AMAN)
  handleScale: function(event) {
    if (this.isVisible) {
      // Ambil ukuran saat ini
      var currentScale = this.el.object3D.scale.x;
      
      // Tentukan seberapa sensitif zoom-nya
      // Semakin kecil angkanya, semakin pelan zoomnya (lebih mudah dikontrol)
      var zoomSpeed = 0.05; 

      // spreadChange > 0 artinya jari melebar (Zoom In)
      // spreadChange < 0 artinya jari menyempit (Zoom Out)
      if (event.detail.spreadChange > 0) {
        currentScale += zoomSpeed; // Tambah ukuran
      } else if (event.detail.spreadChange < 0) {
        currentScale -= zoomSpeed; // Kurangi ukuran
      }

      // PENGAMAN GANDA (SAFETY LOCK)
      // Paksa ukuran tidak boleh tembus batas minimal dan maksimal
      if (currentScale < this.data.minScale) {
          currentScale = this.data.minScale; // Mentok di minimal
      }
      if (currentScale > this.data.maxScale) {
          currentScale = this.data.maxScale; // Mentok di maksimal
      }

      // Terapkan ukuran baru yang sudah aman
      this.el.object3D.scale.set(currentScale, currentScale, currentScale);
    }
  }
});