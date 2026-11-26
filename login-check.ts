import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { verify } from "jsonwebtoken";
import { pool } from "./src/db";
import { AppError, authService } from "./src/modules/auth/auth.service";

const main = async () => {
    const password = "securePassword123";
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
        id: 1,
        name: "Sarah Connor",
        email: "sarah@eventhive.com",
        password: hashedPassword,
        role: "organizer",
    };

    Object.assign(pool, {
        query: async () => ({ rows: [user] }),
    });

    const result = await authService.loginUser({
        email: "SARAH@EVENTHIVE.COM",
        password,
    });

    assert.equal(result.user.id, user.id);
    assert.equal(result.user.email, user.email);
    assert.equal("password" in result.user, false);
    assert.ok(verify(result.token, "test-login-secret"));

    const expectLoginError = async (body: unknown, statusCode: number) => {
        try {
            await authService.loginUser(body);
            assert.fail("Expected login to fail");
        } catch (error) {
            assert.ok(error instanceof AppError);
            assert.equal(error.statusCode, statusCode);
            return error.message;
        }
    };

    await expectLoginError({ email: "invalid", password: "" }, 400);
    const invalidPasswordMessage = await expectLoginError({
        email: user.email,
        password: "wrong",
    }, 401);

    Object.assign(pool, {
        query: async () => ({ rows: [] }),
    });
    const invalidEmailMessage = await expectLoginError({
        email: "unknown@eventhive.com",
        password,
    }, 401);

    assert.equal(invalidEmailMessage, invalidPasswordMessage);
    console.log("Login checks passed");
};

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
