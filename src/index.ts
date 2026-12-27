import { Client } from "discord.js-selfbot-v13";
import { intro, outro, log, spinner, multiselect, confirm, isCancel } from "@clack/prompts";
import { classify, type Sample } from "./activity";

const token = process.env.DISCORD_TOKEN;
const days = Number(process.env.INACTIVE_DAYS ?? 30);
const scanOnly = process.argv.includes("--scan") || process.argv.slice(2).includes("scan");
const dryRun = process.argv.includes("--dry-run");
const protectedIds = new Set((process.env.PROTECTED_GUILDS ?? "").split(",").map(s => s.trim()).filter(Boolean));

async function main() {
  if (!token) throw new Error("DISCORD_TOKEN is required.");
  if (!scanOnly && (!Number.isSafeInteger(days) || days < 1 || days > 3650)) throw new Error("INACTIVE_DAYS must be an integer from 1 to 3650.");
  const client = new Client();
  try {
    const ready = new Promise<void>(resolve => client.once("ready", () => resolve()));
    await client.login(token);
    await ready;
    intro("dci-cleanup");
    log.info("Signed in as " + client.user?.tag + " | " + days + " days" + (dryRun ? " | dry run" : ""));
    const cutoff = Date.now() - days * 86400000;
    const guilds = [...client.guilds.cache.values()];
    if (scanOnly) {
      const total = guilds.length;
      const needed = Math.max(0, total - 99);
      log.info("Servers joined: " + total);
      log.info("Target: fewer than 100 servers (99 maximum)");
      log.info("Servers to leave: " + needed);
      outro(needed === 0 ? "Already under 100 servers." : "Scan complete. No servers were left.");
      return;
    }
    const candidates: {value:string;label:string;hint:string}[] = [];
    const progress = spinner();
    let active = 0, unknown = 0, protectedCount = 0;
    progress.start("Scanning servers");
    for (const [index, guild] of guilds.entries()) {
      progress.message("Scanning " + (index + 1) + "/" + guilds.length + ": " + guild.name);
      if (guild.ownerId === client.user?.id || protectedIds.has(guild.id)) {
        protectedCount++; continue;
      }
      const samples: Sample[] = [];
      try {
        await guild.channels.fetch();
        for (const channel of guild.channels.cache.values()) {
          if (!("messages" in channel) || !channel.messages) continue;
          const sample: Sample = {complete:false,timestamps:[]};
          samples.push(sample);
          try {
            let before: string | undefined;
            for (let page = 0; page < 10; page++) {
              const messages = await channel.messages.fetch({limit:100,...(before ? {before} : {})});
              const batch = [...messages.values()].sort((a,b) => b.createdTimestamp-a.createdTimestamp);
              for (const message of batch) {
                if (message.author.id === client.user?.id && message.createdTimestamp >= cutoff) sample.timestamps.push(message.createdTimestamp);
              }
              const oldest = batch.at(-1);
              if (batch.length < 100 || (oldest && oldest.createdTimestamp < cutoff)) {sample.complete = true; break;}
              if (!oldest || oldest.id === before) break;
              before = oldest.id;
            }
          } catch { /* Inaccessible channels are unknown, never inactive. */ }
        }
      } catch { samples.push({complete:false,timestamps:[]}); }
      const result = classify(samples,cutoff);
      if (result.state === "active") active++;
      else if (result.state === "unknown") unknown++;
      else candidates.push({value:guild.id,label:guild.name,hint:String(guild.memberCount ?? "?")+" members"});
    }
    progress.stop("Scan complete");
    log.info(active+" active, "+candidates.length+" inactive candidates, "+unknown+" unknown, "+protectedCount+" protected");
    log.warn("Activity is limited to scanned message history; threads and other forms of activity may be missing.");
    if (!candidates.length) {outro("No candidates."); return;}
    const selected = await multiselect({message:"Select servers to leave",options:candidates,required:false});
    if (isCancel(selected) || !selected.length) {outro("No changes made.");return;}
    if (dryRun) {log.info("Would leave: "+candidates.filter(c=>selected.includes(c.value)).map(c=>c.label).join(", "));outro("Dry run complete.");return;}
    const approved = await confirm({message:"Leave "+selected.length+" selected servers?",initialValue:false});
    if (isCancel(approved) || !approved) {outro("No changes made.");return;}
    let left=0, failed=0;
    for (const id of selected) {
      const guild = client.guilds.cache.get(id);
      if (!guild || guild.ownerId === client.user?.id || protectedIds.has(id)) {failed++; continue;}
      try {await guild.leave();left++;log.success("Left "+guild.name);}
      catch {failed++;log.error("Could not leave "+guild.name);}
    }
    outro(left+" left, "+failed+" failed.");
  } finally {client.destroy();}
}
main().catch(error => {log.error(error instanceof Error ? error.message : String(error));process.exitCode=1;});
