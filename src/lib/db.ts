import mongoose from "mongoose";

interface MongooseCache {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as unknown as {
  mongooseCache?: MongooseCache;
};

const cached: MongooseCache =
  globalForMongoose.mongooseCache ?? {
    connection: null,
    promise: null,
  };

globalForMongoose.mongooseCache = cached;

export async function connectToDatabase(): Promise<
  typeof mongoose
> {
  const mongoUri = process.env.MONGODB_URI?.trim();
  const databaseName =
    process.env.MONGODB_DB_NAME?.trim() ||
    "ai_companion";

  if (!mongoUri) {
    throw new Error(
      "MONGODB_URI is missing. Add it to .env.local.",
    );
  }

  if (cached.connection) {
    return cached.connection;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(mongoUri, {
      dbName: databaseName,
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    });
  }

  try {
    cached.connection = await cached.promise;

    return cached.connection;
  } catch (error) {
    cached.promise = null;

    throw error;
  }
}