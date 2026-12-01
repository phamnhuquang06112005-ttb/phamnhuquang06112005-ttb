// Tự động cập nhật danh sách dự án trong README.md từ GitHub API.
// Chạy bởi GitHub Actions (Node 20+, không cần cài thư viện).
import { readFile, writeFile } from "node:fs/promises";

const USER = process.env.GH_USER || process.env.GITHUB_REPOSITORY_OWNER;
const TOKEN = process.env.GITHUB_TOKEN;
const LIMIT = Number(process.env.PROJECT_LIMIT || 10);

const res = await fetch(
  `https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`,
  { headers: { Accept: "application/vnd.github+json", ...(TOKEN && { Authorization: `Bearer ${TOKEN}` }) } }
);
if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);

const repos = (await res.json())
  .filter((r) => !r.fork && !r.archived && r.name.toLowerCase() !== USER.toLowerCase())
  .slice(0, LIMIT);

const fmt = (d) => new Date(d).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const esc = (s) => (s || "").replace(/\|/g, "\\|").replace(/\n/g, " ");

const table = [
  "| Dự án | Mô tả | Ngôn ngữ | ⭐ | Cập nhật |",
  "|---|---|---|---|---|",
  ...repos.map(
    (r) =>
      `| [${r.name}](${r.html_url})${r.homepage ? ` · [demo](${r.homepage})` : ""} | ${esc(r.description) || "—"} | ${r.language || "—"} | ${r.stargazers_count} | ${fmt(r.pushed_at)} |`
  ),
].join("\n");

const now = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
let readme = await readFile("README.md", "utf8");
readme = readme
  .replace(/<!-- PROJECTS:START -->[\s\S]*?<!-- PROJECTS:END -->/, `<!-- PROJECTS:START -->\n${table}\n<!-- PROJECTS:END -->`)
  .replace(/<!-- UPDATED:START -->[\s\S]*?<!-- UPDATED:END -->/, `<!-- UPDATED:START -->${now}<!-- UPDATED:END -->`);
await writeFile("README.md", readme);
console.log(`Đã cập nhật ${repos.length} dự án cho ${USER}`);
