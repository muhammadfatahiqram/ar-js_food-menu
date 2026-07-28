AFRAME.registerComponent('marker-logger', {
  init: function () {
    // Buat elemen UI untuk menampilkan data di layar
    this.uiBox = document.createElement('div');
    this.uiBox.style.position = 'fixed';
    this.uiBox.style.top = '10px';
    this.uiBox.style.left = '10px';
    this.uiBox.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
    this.uiBox.style.color = '#00ff00'; // Warna hijau ala hacker matrix
    this.uiBox.style.padding = '10px';
    this.uiBox.style.fontFamily = 'monospace';
    this.uiBox.style.fontSize = '10px';
    this.uiBox.style.zIndex = '9999';
    this.uiBox.style.pointerEvents = 'none'; // Agar bisa ditembus sentuhan
    document.body.appendChild(this.uiBox);
  },

  tick: function () {
    // Fungsi ini jalan 60x per detik
    var marker = this.el;
    
    if (marker.object3D.visible) {
      // 1. AMBIL POSISI (X, Y, Z)
      var pos = marker.object3D.position;
      
      // 2. AMBIL ROTASI (X, Y, Z) dalam Euler Degree
      var rot = marker.object3D.rotation;
      
      // 3. AMBIL JARAK (Distance) dari Kamera
      // Jarak Euclidean sederhana (Akar dari x^2 + y^2 + z^2)
      var distance = Math.sqrt(pos.x*pos.x + pos.y*pos.y + pos.z*pos.z);

      // 4. Tampilkan di Layar
      this.uiBox.innerHTML = `
        <strong>[DATA DETEKSI MARKER]</strong><br>
        STATUS: <span style="color:lime">TERDETEKSI</span><br>
        --------------------------<br>
        POS X : ${pos.x.toFixed(3)}<br>
        POS Y : ${pos.y.toFixed(3)}<br>
        POS Z : ${pos.z.toFixed(3)}<br>
        --------------------------<br>
        ROT X : ${(rot.x * 57.29).toFixed(2)}°<br>
        ROT Y : ${(rot.y * 57.29).toFixed(2)}°<br>
        ROT Z : ${(rot.z * 57.29).toFixed(2)}°<br>
        --------------------------<br>
        DIST  : ${distance.toFixed(3)} meter (estimasi)<br>
      `;
      
      // JIKA ANDA BUTUH MATRIKS RAW 4x4 UNTUK SKRIPSI:
      console.log(marker.object3D.matrix.elements); 

    } else {
      this.uiBox.innerHTML = `
        <strong>[DATA DETEKSI MARKER]</strong><br>
        STATUS: <span style="color:red">MENCARI...</span>
      `;
    }
  }
});