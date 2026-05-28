const express = require ('express');
const app = express();
const PORT = 3150;

const db = require('./models');
const cardRoutes = require('./routes/card.routes');

db.sequelize.authenticate()
    .then(() => {console.log('DB connection successful')})
    .catch((err) => {console.error('DB connection failed:', (err.message))});

app.use(express.json());
app.use('/uploads', express.static('uploads'))
// prefix
app.use('/cards', cardRoutes)

app.get('/', (req, res) => {
    res.send('hello world!');
});


app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
