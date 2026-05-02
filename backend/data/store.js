import { randomUUID } from 'crypto';

export const store = {
  users: [],
  organizations: [],
  assets: [],
  risks: [],
  assessments: [],
};

const newId = () => randomUUID();

export const insert = (collection, doc) => {
  const record = { _id: newId(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...doc };
  store[collection].push(record);
  return record;
};

export const findOne = (collection, predicate) => store[collection].find(predicate) || null;
export const findById = (collection, id) => store[collection].find((d) => d._id === id) || null;
export const findMany = (collection, predicate = () => true) => store[collection].filter(predicate);

export const update = (collection, id, patch) => {
  const idx = store[collection].findIndex((d) => d._id === id);
  if (idx === -1) return null;
  store[collection][idx] = { ...store[collection][idx], ...patch, updatedAt: new Date().toISOString() };
  return store[collection][idx];
};

export const remove = (collection, id) => {
  const idx = store[collection].findIndex((d) => d._id === id);
  if (idx === -1) return false;
  store[collection].splice(idx, 1);
  return true;
};