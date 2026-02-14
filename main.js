// --- IMAGE COMPRESSION ---
async function compressImage(dataURL, maxWidth = 800, maxHeight = 800, quality = 0.6) {
  return new Promise(resolve => {
    const img = new Image();
    img.src = dataURL;
    img.onload = () => {
      let width = img.width, height = img.height;
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
  });
}

let frontBase64 = null, backBase64 = null, paymentBase64 = null;

// --- FILE UPLOAD SETUP ---
function setupFile(id, previewId, type) {
  const input = document.getElementById(id);
  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async e => {
      const compressed = await compressImage(e.target.result);
      document.getElementById(previewId).src = compressed;
      if (type === 'front') frontBase64 = compressed;
      else if (type === 'back') backBase64 = compressed;
      else if (type === 'payment') paymentBase64 = compressed;
      updatePreview();
    };
    reader.readAsDataURL(file);
  });
}

setupFile("frontID", "frontPreview", "front");
setupFile("backID", "backPreview", "back");
setupFile("paymentProof", "paymentPreview", "payment");

// --- CAMERA CAPTURE ---
async function captureCamera(type) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const video = document.createElement('video');
    video.style.display = 'none';
    document.body.appendChild(video);
    video.srcObject = stream;
    await video.play();
    await new Promise(r => { if (video.readyState >= 3) r(); else video.onloadeddata = r; });
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataURL = canvas.toDataURL('image/jpeg', 0.9);
    const compressed = await compressImage(dataURL);
    if (type === 'front') { document.getElementById('frontPreview').src = compressed; frontBase64 = compressed; }
    else if (type === 'back') { document.getElementById('backPreview').src = compressed; backBase64 = compressed; }
    else if (type === 'payment') { document.getElementById('paymentPreview').src = compressed; paymentBase64 = compressed; }
    stream.getTracks().forEach(track => track.stop());
    document.body.removeChild(video);
    alert(type.charAt(0).toUpperCase() + type.slice(1) + " captured successfully!");
    updatePreview();
  } catch (err) { alert("Camera not available: " + err.message); }
}

// --- LIVE PREVIEW ---
function updatePreview() {
  const preview = document.getElementById('livePreview');
  preview.innerHTML = `
    <h3 style="color:gold;">Live Preview:</h3>
    <div><b>First Name:</b> ${document.getElementById('firstName').value}</div>
    <div><b>Last Name:</b> ${document.getElementById('lastName').value}</div>
    <div><b>Age:</b> ${document.getElementById('age').value}</div>
    <div><b>Gender:</b> ${document.getElementById('gender').value}</div>
    <div><b>Marital Status:</b> ${document.getElementById('marital').value}</div>
    <div><b>County:</b> ${document.getElementById('county').value}</div>
    <div><b>Sub-County:</b> ${document.getElementById('subcounty').value}</div>
    <div><b>Postal Address:</b> ${document.getElementById('postal').value}</div>
    <div><b>Occupation:</b> ${document.getElementById('occupation').value}</div>
    <div class="image-row">
      <div><b>Front ID</b>${frontBase64? `<img src="${frontBase64}">` : "Not uploaded"}</div>
      <div><b>Back ID</b>${backBase64? `<img src="${backBase64}">` : "Not uploaded"}</div>
      <div><b>Payment Proof</b>${paymentBase64? `<img src="${paymentBase64}">` : "Not uploaded"}</div>
    </div>
    <div style="margin-top:10px;"><b>Payment Account:</b> <span id="accountNum">1344557554</span>
      <button class="copy-btn" onclick="navigator.clipboard.writeText(document.getElementById('accountNum').innerText).then(()=>alert('Copied!'))"> Copy Account</button>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => { updatePreview(); });

// --- PDF GENERATION ---
function generatePDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFontSize(16); doc.text("Freemason Lodge Nairobi", 15, 20);
  doc.setFontSize(12); doc.text("Registration Receipt", 15, 28);
  let y = 40;
  const fields = {
    "First Name": document.getElementById('firstName').value,
    "Last Name": document.getElementById('lastName').value,
    "Age": document.getElementById('age').value,
    "Gender": document.getElementById('gender').value,
    "Marital Status": document.getElementById('marital').value,
    "County": document.getElementById('county').value,
    "Sub-County": document.getElementById('subcounty').value,
    "Postal Address": document.getElementById('postal').value,
    "Occupation": document.getElementById('occupation').value,
    "Registration Fee": "Ksh. 1,666",
    "Payment Account": "KCB 1344557554"
  };
  for (let key in fields) { doc.text(key + ": " + fields[key], 15, y); y += 8; }
  if (frontBase64) doc.addImage(frontBase64, 'JPEG', 15, y, 60, 40);
  if (backBase64) doc.addImage(backBase64, 'JPEG', 85, y, 60, 40);
  if (paymentBase64) doc.addImage(paymentBase64, 'JPEG', 155, y, 40, 40);
  return doc;
}

// --- FORM SUBMISSION ---
document.getElementById("regForm").addEventListener("submit", async e => {
  e.preventDefault();

  // Validation
  const fields = ['firstName','lastName','age','gender','marital','county','subcounty','postal','occupation'];
  for (const f of fields) if (!document.getElementById(f).value) { alert("Fill all fields"); return; }
  if (!frontBase64 || !backBase64 || !paymentBase64) { alert("Upload all files"); return; }

  // Show loader
  document.getElementById('loader').style.display = 'flex';

  const pdf = generatePDF();
  const pdfBase64 = pdf.output('datauristring').split(',')[1];
  const payload = {
    firstName: document.getElementById('firstName').value,
    lastName: document.getElementById('lastName').value,
    age: document.getElementById('age').value,
    gender: document.getElementById('gender').value,
    marital: document.getElementById('marital').value,
    county: document.getElementById('county').value,
    subcounty: document.getElementById('subcounty').value,
    postal: document.getElementById('postal').value,
    occupation: document.getElementById('occupation').value,
    pdfAttachment: pdfBase64,
    pdfFileName: `${document.getElementById('firstName').value}_${document.getElementById('lastName').value}_Freemason.pdf`,
    frontID: frontBase64.split(',')[1],
    backID: backBase64.split(',')[1],
    paymentProof: paymentBase64.split(',')[1]
  };

  try {
    const response = await fetch('/register', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    document.getElementById('loader').style.display = 'none';
    if (response.ok) {
      document.getElementById('successMsg').style.display = "block";
      document.getElementById('successMsg').innerText = " Registration submitted! PDF downloaded & email sent.";
      pdf.save(payload.pdfFileName);
    } else {
      alert(result.error || "Failed to send registration.");
    }
  } catch (err) {
    console.error(err);
    document.getElementById('loader').style.display = 'none';
    alert("Error connecting to server.");
  }
});