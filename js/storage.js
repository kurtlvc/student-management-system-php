
class StorageManager {

    /**
     * Creates a new StorageManager tied to a specific localStorage key.
     * @param {string} key - The localStorage key to read from and write to.
     */
    constructor(key) {
        this.key = key;
    }

    /**
     * Loads and parses the stored JSON data for this key.
     * Returns an empty array if no data has been saved yet.
     * @returns {Array} The parsed data array, or [] if nothing is stored.
     */
    load() {
        const data = localStorage.getItem(this.key);
        return data ? JSON.parse(data) : [];
    }

    /**
     * Serializes the given data to JSON and writes it to localStorage.
     * @param {Array} data - The array of objects to persist.
     */
    save(data) {
        localStorage.setItem(this.key, JSON.stringify(data));
    }
}