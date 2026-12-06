/**
 * Preview today's video social pack + dry-run publish report (no network posts).
 * Usage: npx tsx scripts/preview-social-daily.ts
 */
import { getDailySocialPack } from "../lib/socialPosts";
import { runDailyVideoSocialPublish } from "../lib/socialPublish";

async function main() {
  const pack = getDailySocialPack();
  const publish = await runDailyVideoSocialPublish({ dryRun: true });
  console.log(
    JSON.stringify(
      {
        pack: {
          dateKey: pack.dateKey,
          theme: pack.theme,
          pageUrl: pack.pageUrl,
          video: pack.video,
          xLength: pack.x.length,
        },
        publish,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
