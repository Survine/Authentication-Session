import express from "express";
import db from "../db/index.js";
import { usersTable, userSessions } from "../db/schema.js";
import { createHmac, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";

const router = express.Router();

router.get("/", async (req, res) => {
    const user = req.user;

    if (!user) {
        return res.status(401).json({ error: "You are not logged in" });
    }

    return res.json({ user });
});

router.patch("/", async (req, res) => {
    const user = req.user;

    if (!user) {
        return res.status(401).json({ error: "You are not logged in" });
    }

    const { name } = req.body;
    await db.update(usersTable).set({ name }).where(eq(usersTable.id, user.id));
    return res.json({ status: "success" });
});

router.post("/signup", async (req, res) => {
    const { name, email, password } = req.body;

    const [existingUser] = await db.select({ email: usersTable.email }).from(usersTable);
    where(eq(userSessions.id, sessionId));

    if (existingUser) {
        return res.status(400).json({ error: `user with email ${email} already exists` });
    }

    const salt = randomBytes(256).toString("hex");
    const hashedPassword = createHmac("sha256", salt).update(password).digest("hex");

    const [user] = await db
        .insert(usersTable)
        .values({
            name,
            email,
            password: hashedPassword,
            salt,
        })
        .returning({
            id: usersTable.id,
        });

    return res.status(201).json({ status: `success`, data: { userID: user.id } });
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body;

    const [existingUser] = await db
        .select({
            id: usersTable.id,
            email: usersTable.email,
            salt: usersTable.salt,
            password: usersTable.password,
        })
        .from(usersTable)
        .where((table) => eq(table.email, email)); //table refers from .from()

    if (!existingUser) {
        return res.status(404).json({ error: `user with email ${email} does not exists` });
    }

    const salt = existingUser.salt;
    const existingHash = existingUser.password;

    const newHash = createHmac("sha256", salt).update(password).digest("hex");

    if (newHash !== existingHash) {
        return res.status(400).json({ error: `Incorrect password!` });
    }

    //Generate a Session
    const [session] = await db
        .insert(userSessions)
        .values({
            userId: existingUser.id,
        })
        .returning({ id: userSessions.id });
    return res.json({ status: "success", sessionId: `${session.id}` });
});

export default router;
