import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile } from "fs/promises";

const isDesktopBuild = process.env.DESKTOP_BUILD === 'true';

const allowlist = [
  "@google/generative-ai",
  "@google/genai",
  "axios",
  "connect-pg-simple",
  "cors",
  "date-fns",
  "drizzle-orm",
  "drizzle-zod",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "openai",
  "passport",
  "passport-local",
  "pg",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

const desktopAllowlist = [
  ...allowlist,
  "groq-sdk",
  "elevenlabs",
  "msedge-tts",
  "node-fetch",
  "whatwg-url",
  "tr46",
  "webidl-conversions",
  "p-limit",
  "p-retry",
  "yocto-queue",
  "form-data",
  "formdata-node",
  "form-data-encoder",
  "node-domexception",
  "fetch-blob",
  "web-streams-polyfill",
  "agentkeepalive",
  "humanize-ms",
  "ms",
];

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];

  const activeAllowlist = isDesktopBuild ? desktopAllowlist : allowlist;
  const externals = allDeps.filter((dep) => !activeAllowlist.includes(dep));

  if (isDesktopBuild) {
    console.log("Desktop build mode: bundling extra dependencies");
    externals.push("@electric-sql/pglite");
  }

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
