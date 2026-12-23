import { useState, useEffect, useRef } from "react";
import {
  collection, addDoc, updateDoc, deleteDoc, doc,
  onSnapshot, query, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../contexts/AuthContext";

/**
 * @param {string} collectionName
 * @param {import("firebase/firestore").QueryConstraint[]} [constraints]
 * @param {any[]} [constraintDeps]
 * @param {{ enabled?: boolean }} [opts]
 */
export function useCollection(collectionName, constraints = [], constraintDeps = [], opts = {}) {
  const { enabled = true } = opts;
  const { user, userProfile } = useAuth();
  const shopId = userProfile?.shopId;
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);

  const constraintsRef = useRef(constraints);
  constraintsRef.current = constraints;

  useEffect(() => {
    if (!enabled || !user) {
      setData([]);
      setLoading(false);
      setError(null);
      return;
    }

    if (!shopId) {
      setData([]);
      setLoading(false);
      setError(new Error("Shop ID is missing or profile is incomplete."));
      return;
    }

    setLoading(true);
    setError(null);

    const q = query(
      collection(db, "shops", shopId, collectionName),
      ...constraintsRef.current
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setData(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error(`Firestore [${collectionName}] error:`, err);
        setError(err);
        setLoading(false);
      }
    );

    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionName, user, shopId, enabled, ...constraintDeps]);

  const add = async (data) => {
    if (!user || !shopId) throw new Error("Login required");
    const { id: _id, ...clean } = data || {};
    return addDoc(collection(db, "shops", shopId, collectionName), {
      ...clean,
      createdByUid: clean.createdByUid || user?.uid || "",
      createdByName: clean.createdByName || userProfile?.name || user?.email || "",
      createdAt: serverTimestamp(),
    });
  };

  const update = async (id, data) => {
    if (!user || !shopId) throw new Error("Login required");
    const { id: _id, createdAt: _createdAt, ...clean } = data || {};
    return updateDoc(doc(db, "shops", shopId, collectionName, id), {
      ...clean,
      updatedByUid: user?.uid || "",
      updatedByName: userProfile?.name || user?.email || "",
      updatedAt: serverTimestamp(),
    });
  };

  const remove = async (id) => {
    if (!user || !shopId) throw new Error("Login required");
    return deleteDoc(doc(db, "shops", shopId, collectionName, id));
  };

  return { data, loading, error, add, update, remove };
}
