const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  // The book shown with the "Reading now" label. Saved here so every device on this account agrees.
  readingNowBookId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Book",
    default: null
  }
});

module.exports = mongoose.model("User", userSchema);