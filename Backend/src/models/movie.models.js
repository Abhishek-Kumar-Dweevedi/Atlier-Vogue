import mongoose from "mongoose";

const moviesc = new mongoose.Schema({}, {strict: false});

export default mongoose.model("movie", moviesc, "movies");