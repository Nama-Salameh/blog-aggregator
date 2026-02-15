import { Feed, feed_follows, feeds, users } from "src/schema.js";
import { db } from "..";
import { and, eq, sql } from "drizzle-orm";
import { fetchFeed } from "src/rssFeed";
import { createPost } from "./posts";

export async function createFeed(name: string, url: string, userId: string): Promise<Feed> {   
    const [feed] = await db
        .insert(feeds)
        .values({ 
            name, 
            url, 
            userId,
        })
        .returning();
    return feed;
}

export async function getFeeds(){
    return await db.select({
        feedName: feeds.name,
        feedUrl: feeds.url,
        userName: users.name
    }).from(feeds).innerJoin(users, eq(feeds.userId, users.id));
}

export async function getFeedByUrl(url: string) {
    const feed = await db.select().from(feeds).where(eq(feeds.url, url));
    return feed[0];
}

export async function createFeedFollow(userId: string, feedId: string) {
    const [feedFollow] = await db.insert(feed_follows).values({ userId, feedId }).returning();

    const feed = await db.select({
        id: feed_follows.id,
        createdAt: feed_follows.createdAt,
        updatedAt: feed_follows.updatedAt,
        userName: users.name,
        feedName: feeds.name
    }).from(feed_follows)
    .innerJoin(users, eq(feed_follows.userId, users.id))
    .innerJoin(feeds, eq(feed_follows.feedId, feeds.id))
    .where(eq(feed_follows.id, feedFollow.id));

    return feed;
}

export async function getFeedFollowsForUser(userId: string) {
    const feedFollows = await db.select({
        feedName: feeds.name,
        userName: users.name
    }).from(feed_follows)
    .innerJoin(users, eq(feed_follows.userId, users.id))
    .innerJoin(feeds, eq(feed_follows.feedId, feeds.id))
    .where(eq(feed_follows.userId, userId));

    return feedFollows;
}

export async function deleteFeedFollowByUserAndUrl(userId: string, url: string ) {
    const [feed] = await db.select().from(feeds).where(eq(feeds.url, url));
    if (!feed) {
        throw new Error(`Feed with URL '${url}' not found.`);
    }
    const result = await db.delete(feed_follows)
        .where(
            and(
            eq(feed_follows.userId, userId),
            eq(feed_follows.feedId, feed.id)
        )
        ).returning();

    if (result.length === 0) {
        throw new Error(`You are not following the feed with URL '${url}'.`);
    }

    return result;
}

export async function markFeedFetched(feedId: string) {
    await db.update(feeds)
        .set({
            lastFetchedAt: new Date(),
            updatedAt: new Date() 
        })
        .where(eq(feeds.id, feedId));
}
         
export async function getNextFeedToFetch() {
    const result = await db.select()
    .from(feeds)
    .orderBy(sql`last_fetched_at NULLS FIRST`)
    .limit(1);
    
    return result[0] ?? null;
}

export async function scrapeFeeds(){
    const feedToFetch = await getNextFeedToFetch();
    if (!feedToFetch) {
        console.log("No feeds to fetch.");
        return;
    }
    console.log(`Fetching feed: ${feedToFetch.name} (${feedToFetch.url})`);

    await markFeedFetched(feedToFetch.id);
    const feedData = await fetchFeed(feedToFetch.url);

    for (const item of feedData.channel.item) {
        const publishedAt = item.pubDate
            ? new Date(item.pubDate)
            : undefined;

        await createPost({
            title: item.title ?? "No title",
            url: item.link ?? "",
            description: item.description ?? "",
            published_at: publishedAt ?? new Date(),
            feed_id: feedToFetch.id,
        });
    }
}

export function parseDuration(durationStr: string): number {
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);

  if (!match) {
    throw new Error("Invalid duration format. Use 1s, 1m, 1h, etc.");
  }

  const value = parseInt(match[1]);
  const unit = match[2];

  switch (unit) {
    case "ms":
      return value;
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    default:
      throw new Error("Invalid time unit");
  }
}
