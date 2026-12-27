// In-memory stand-in for the User model, used by the tests (no database needed).
// It supports exactly the calls the auth code makes.
const crypto = require("crypto");

const makeFakeUser = () => {
    const docs = new Map();
    const fake = {
        docs,
        failNextUpsertWithDuplicateKey: false,

        findOneAndUpdate(filter, update) {
            const run = () => {
                if (fake.failNextUpsertWithDuplicateKey) {
                    fake.failNextUpsertWithDuplicateKey = false;
                    // the other request "created" the account a moment before us
                    if (![...docs.values()].some((d) => d.googleId === filter.googleId)) {
                        const id = crypto.randomBytes(12).toString("hex");
                        docs.set(id, { _id: id, googleId: filter.googleId, trip: [], tokenVersion: 0 });
                    }
                    const error = new Error("E11000 duplicate key");
                    error.code = 11000;
                    throw error;
                }

                let doc = [...docs.values()].find((d) => d.googleId === filter.googleId);

                if (!doc) {
                    const id = crypto.randomBytes(12).toString("hex");
                    doc = { _id: id, googleId: filter.googleId, trip: [], tokenVersion: 0, createdAt: new Date() };
                    docs.set(id, doc);
                }

                Object.assign(doc, update.$set);
                return { ...doc };
            };

            return { lean: async () => run() };
        },

        findById(id) {
            return { lean: async () => (docs.has(String(id)) ? { ...docs.get(String(id)) } : null) };
        },

        async updateOne(filter, update) {
            const doc = docs.get(String(filter._id));
            if (!doc) return { matchedCount: 0 };
            if (update.$set) Object.assign(doc, update.$set);
            if (update.$inc) for (const [k, v] of Object.entries(update.$inc)) doc[k] = (doc[k] || 0) + v;
            return { matchedCount: 1 };
        },

        async deleteOne(filter) {
            return { deletedCount: docs.delete(String(filter._id)) ? 1 : 0 };
        }
    };

    return fake;
};

module.exports = { makeFakeUser };
