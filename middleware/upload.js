const multer = require('multer')
const path = require('path')

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const folderMap = {
            'card': 'cards',
            'set': 'sets',
            'inventory': 'inventories',
        };
        const folder = folderMap[req.uploadType];
        cb(null, path.join(__dirname, `../uploads/${folder}`));
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        // gabungkan nama dr yg atas dengan ekstensi (.jpg, .png, dll)
        const name = uniqueSuffix + path.extname(file.originalname)
        cb(null, name)
    }
})

module.exports = multer({ storage });