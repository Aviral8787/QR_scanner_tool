const QRCode = require('qrcode');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const baseUrl = 'https://yourdomain.com/public/index.html?session=';

for (let i = 0; i < 50; i++) {
    const sessionId = uuidv4();
    const fullUrl = `${baseUrl}${sessionId}`;
    QRCode.toFile(`./qrcodes/qr_${i + 1}.png`, fullUrl, { width: 300 }, function (err) {
        if (err) throw err;
        console.log(`QR Code ${i + 1} saved for session: ${sessionId}`);
        fs.appendFileSync('sessions.txt', `${i + 1},${sessionId}
`);
    });
}
