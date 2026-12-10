import "server-only";

import { createConnection } from "node:net";
import { isAbsolute } from "node:path";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

/** Let Nodemailer connect to the private Unix socket when mail is relayed by the host. */
function connectLocalRelay(path: string): NonNullable<SMTPTransport.Options["getSocket"]> {
  return (_options, callback) => {
    const socket = createConnection(path);
    const timeout = setTimeout(() => socket.destroy(new Error("Local SMTP relay connection timed out.")), 5_000);
    const fail = (error: Error) => {
      clearTimeout(timeout);
      callback(error, undefined);
    };
    socket.once("error", fail);
    socket.once("connect", () => {
      clearTimeout(timeout);
      socket.off("error", fail);
      callback(null, { connection: socket });
    });
  };
}

/** Centralize mail availability so account workflows can select an appropriate fallback. */
export function portalMailConfig() {
  const { APP_ORIGIN, SMTP_HOST, SMTP_FROM, SMTP_USER, SMTP_PASSWORD, SMTP_UNIX_SOCKET } = process.env;
  if (!APP_ORIGIN || !SMTP_FROM || (!SMTP_HOST && !SMTP_UNIX_SOCKET) ||
    Boolean(SMTP_USER) !== Boolean(SMTP_PASSWORD)) return null;

  let origin: URL;
  try {
    origin = new URL(APP_ORIGIN);
  } catch {
    return null;
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if ((origin.protocol !== "https:" && !(local && origin.protocol === "http:")) ||
    origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) return null;

  if (SMTP_UNIX_SOCKET && (!isAbsolute(SMTP_UNIX_SOCKET) || SMTP_HOST || SMTP_USER || SMTP_PASSWORD)) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  const secure = !SMTP_UNIX_SOCKET && port === 465;
  // The host relay is reached over a private Unix socket. Network SMTP still requires TLS.
  const allowPlaintext = Boolean(SMTP_UNIX_SOCKET) || (process.env.SMTP_LOCAL_TEST === "1" && local &&
    ["localhost", "127.0.0.1", "[::1]"].includes(SMTP_HOST ?? ""));
  return {
    origin,
    from: SMTP_FROM,
    smtp: {
      host: SMTP_HOST,
      getSocket: SMTP_UNIX_SOCKET ? connectLocalRelay(SMTP_UNIX_SOCKET) : undefined,
      port,
      secure,
      requireTLS: !secure && !allowPlaintext,
      ignoreTLS: !secure && allowPlaintext,
      auth: SMTP_USER && SMTP_PASSWORD ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
      disableFileAccess: true,
      disableUrlAccess: true,
    },
  };
}
