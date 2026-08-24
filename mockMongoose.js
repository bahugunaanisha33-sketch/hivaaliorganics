const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "..", "db.json");

function generateId() {
  return Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
}

// 18 Default seed products
const defaultProducts = [
  {
    name: "Aam Achaar",
    category: "achaar",
    description: "Tangy and spicy homemade mango pickle made with premium mustard oil.",
    price: 250,
    image: "images/products/achaar-aam.jpg",
    stock: 50
  },
  {
    name: "Kathal Achaar",
    category: "achaar",
    description: "Traditional jackfruit pickle with a blend of aromatic spices.",
    price: 280,
    image: "images/products/achaar-kathal.jpg",
    stock: 30
  },
  {
    name: "Lingda Achaar",
    category: "achaar",
    description: "Rare Himalayan fiddlehead fern pickle, harvested wild from hill valleys.",
    price: 320,
    image: "images/products/achaar-lingda.jpg",
    stock: 20
  },
  {
    name: "Gwiraal Achaar",
    category: "achaar",
    description: "Authentic orchid flower bud pickle, a local pahadi delicacy.",
    price: 300,
    image: "images/products/achaar-gwiraal.jpg",
    stock: 25
  },
  {
    name: "Aamla Achaar",
    category: "achaar",
    description: "Healthy and tangy gooseberry pickle, rich in Vitamin C.",
    price: 240,
    image: "images/products/achaar-aamla.jpg",
    stock: 40
  },
  {
    name: "Lehsun Achaar",
    category: "achaar",
    description: "Garlic pickle spiced to perfection, loaded with local hill garlic.",
    price: 260,
    image: "images/products/achaar-lehsun.jpg",
    stock: 35
  },
  {
    name: "Mix Achaar",
    category: "achaar",
    description: "A combination of local organic vegetables pickled with traditional methods.",
    price: 230,
    image: "images/products/achaar-mix.jpg",
    stock: 45
  },
  {
    name: "Malta Juice",
    category: "juice",
    description: "Freshly squeezed juice from local Malta (sweet orange) of Uttarakhand.",
    price: 180,
    image: "images/products/juice-malta.jpg",
    stock: 60
  },
  {
    name: "Amla Juice",
    category: "juice",
    description: "Pure extract of organic hill amla, rich in antioxidants.",
    price: 200,
    image: "images/products/juice-category.jpg",
    stock: 50
  },
  {
    name: "Buransh Juice",
    category: "juice",
    description: "Premium Himalayan Rhododendron flower juice, good for the heart.",
    price: 220,
    image: "images/products/juice-buransh.jpg",
    stock: 40
  },
  {
    name: "Pahadi Laal Chawal",
    category: "chawal",
    description: "Traditional nutrient-dense red rice cultivated in the high hills.",
    price: 150,
    image: "images/products/chawal-category.jpg",
    stock: 100
  },
  {
    name: "Pahadi Rajma",
    category: "daal",
    description: "Organic red kidney beans grown in the pristine climate of Uttarakhand.",
    price: 190,
    image: "images/products/daal-category.jpg",
    stock: 80
  },
  {
    name: "Udad Daal",
    category: "daal",
    description: "High-protein whole black gram lentils, organically harvested.",
    price: 120,
    image: "images/products/daal-category.jpg",
    stock: 95
  },
  {
    name: "Sonth Daal",
    category: "daal",
    description: "Traditional dried ginger-flavored hill lentils.",
    price: 140,
    image: "images/products/daal-category.jpg",
    stock: 75
  },
  {
    name: "Soyabean Daal",
    category: "daal",
    description: "Organic black soyabean daal, rich in proteins and fiber.",
    price: 110,
    image: "images/products/daal-category.jpg",
    stock: 90
  },
  {
    name: "Chaunsa Daal",
    category: "daal",
    description: "Traditional roasted black gram lentils, extremely aromatic.",
    price: 130,
    image: "images/products/daal-category.jpg",
    stock: 85
  },
  {
    name: "Kaali Daal",
    category: "daal",
    description: "Uttarakhand special black lentils grown without pesticides.",
    price: 120,
    image: "images/products/daal-category.jpg",
    stock: 85
  },
  {
    name: "Bhatt ki Daal",
    category: "daal",
    description: "Unique local black beans, the star ingredient of Bhatt ki Churkani.",
    price: 160,
    image: "images/products/daal-category.jpg",
    stock: 70
  }
];

function readDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const seededDb = {
        Product: defaultProducts.map(p => ({
          ...p,
          _id: generateId(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })),
        User: [],
        Order: []
      };
      fs.writeFileSync(DB_PATH, JSON.stringify(seededDb, null, 2), "utf8");
      return seededDb;
    }
    const content = fs.readFileSync(DB_PATH, "utf8");
    return JSON.parse(content);
  } catch (err) {
    console.error("Failed to read database, returning empty object", err);
    return { Product: [], User: [], Order: [] };
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write to database", err);
  }
}

function match(item, filter) {
  if (!filter) return true;
  for (let key in filter) {
    let val = filter[key];
    
    // Support regex matching
    if (val instanceof RegExp) {
      if (!val.test(item[key])) return false;
      continue;
    }
    
    // Support Mongoose operators like $ne
    if (val && typeof val === "object") {
      if ("$ne" in val) {
        if (item[key] === val.$ne) return false;
        continue;
      }
    }
    
    // Direct matching
    if (item[key] !== val) {
      return false;
    }
  }
  return true;
}

function createQuery(promise) {
  const p = promise.then(res => res);
  
  p.sort = function(sortObj) {
    const sortedPromise = promise.then(arr => {
      if (!Array.isArray(arr)) return arr;
      const keys = Object.keys(sortObj);
      if (keys.length === 0) return arr;
      const key = keys[0];
      const dir = sortObj[key]; // 1 or -1
      return [...arr].sort((a, b) => {
        if (a[key] < b[key]) return -1 * dir;
        if (a[key] > b[key]) return 1 * dir;
        return 0;
      });
    });
    return createQuery(sortedPromise);
  };
  
  p.select = function(selectStr) {
    const selectedPromise = promise.then(arr => {
      const selectFields = selectStr.split(" ");
      const removeFields = selectFields.filter(f => f.startsWith("-")).map(f => f.slice(1));
      
      const process = (item) => {
        if (!item) return item;
        let newItem = JSON.parse(JSON.stringify(item));
        if (removeFields.length > 0) {
          removeFields.forEach(f => delete newItem[f]);
        }
        return newItem;
      };
      return Array.isArray(arr) ? arr.map(process) : process(arr);
    });
    return createQuery(selectedPromise);
  };
  
  p.populate = function(pathStr) {
    const populatedPromise = promise.then(arr => {
      const db = readDb();
      const process = (item) => {
        if (!item) return item;
        let newItem = JSON.parse(JSON.stringify(item));
        
        // Cart populating
        if (newItem.cart && Array.isArray(newItem.cart)) {
          newItem.cart = newItem.cart.map(cartItem => {
            const pId = cartItem.product;
            const product = db.Product ? db.Product.find(p => p._id === pId) : null;
            return { ...cartItem, product };
          });
        }
        
        // Order items populating
        if (newItem.items && Array.isArray(newItem.items)) {
          newItem.items = newItem.items.map(orderItem => {
            const pId = orderItem.product;
            const product = db.Product ? db.Product.find(p => p._id === pId) : null;
            return { ...orderItem, product };
          });
        }
        
        return newItem;
      };
      return Array.isArray(arr) ? arr.map(process) : process(arr);
    });
    return createQuery(populatedPromise);
  };
  
  return p;
}

class MockModel {
  constructor(data) {
    Object.assign(this, data);
    if (!this._id) {
      this._id = generateId();
    }
  }

  async save() {
    const db = readDb();
    const collectionName = this.constructor.modelName;
    if (!db[collectionName]) db[collectionName] = [];
    
    this.updatedAt = new Date().toISOString();
    if (!this.createdAt) {
      this.createdAt = this.updatedAt;
    }

    const index = db[collectionName].findIndex(item => item._id === this._id);
    if (index !== -1) {
      db[collectionName][index] = JSON.parse(JSON.stringify(this));
    } else {
      db[collectionName].push(JSON.parse(JSON.stringify(this)));
    }
    writeDb(db);
    return this;
  }
}

// Model static methods
MockModel.find = function(filter) {
  const db = readDb();
  const items = db[this.modelName] || [];
  const filtered = items.filter(item => match(item, filter));
  const instances = filtered.map(item => new this(item));
  return createQuery(Promise.resolve(instances));
};

MockModel.findOne = function(filter) {
  const db = readDb();
  const items = db[this.modelName] || [];
  const found = items.find(item => match(item, filter));
  const instance = found ? new this(found) : null;
  return createQuery(Promise.resolve(instance));
};

MockModel.findById = function(id) {
  const db = readDb();
  const items = db[this.modelName] || [];
  const found = items.find(item => item._id === String(id));
  const instance = found ? new this(found) : null;
  return createQuery(Promise.resolve(instance));
};

MockModel.create = async function(data) {
  const instance = new this(data);
  await instance.save();
  return instance;
};

MockModel.findByIdAndUpdate = async function(id, updateData, options) {
  const instance = await this.findById(id);
  if (!instance) return null;
  
  if (updateData.$set) {
    Object.assign(instance, updateData.$set);
  } else {
    Object.assign(instance, updateData);
  }
  
  await instance.save();
  return instance;
};

MockModel.findByIdAndDelete = async function(id) {
  const db = readDb();
  const collectionName = this.modelName;
  const items = db[collectionName] || [];
  const index = items.findIndex(item => item._id === String(id));
  if (index === -1) return null;
  
  const deleted = items.splice(index, 1)[0];
  writeDb(db);
  return new this(deleted);
};

const mockMongoose = {
  Schema: class Schema {
    constructor(definition, options) {
      this.definition = definition;
      this.options = options;
    }
  },
  model: function(name, schema) {
    class CustomModel extends MockModel {}
    CustomModel.modelName = name;
    return CustomModel;
  },
  connect: async function(uri) {
    console.log("⚡ [MockMongoose] Connected to mock file-based database successfully.");
    return true;
  },
  Types: {
    ObjectId: String
  }
};

mockMongoose.Schema.Types = {
  ObjectId: String
};

module.exports = mockMongoose;
