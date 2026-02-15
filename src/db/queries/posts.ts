import { feed_follows, feeds, posts } from "src/schema";
import { db } from "..";
import { eq, sql } from "drizzle-orm";

export async function createPost( data: {
    feed_id: string,
    title: string, 
    url: string, 
    description?: string, 
    published_at?: Date
    }) {
    const [post] = await db
        .insert(posts)
        .values({ ...data, updatedAt: new Date()})
        .returning();

    return post;
}

export async function getPostsForUser(userId: string, limit: number = 2) {
    const userPosts = await db.select({
        title: posts.title,
        url: posts.url,
        description: posts.description,
        publishedAt: posts.published_at
    }).from(posts)
    .innerJoin(feeds, eq(posts.feed_id, feeds.id))
    .innerJoin(feed_follows, eq(feeds.id, feed_follows.feedId))
    .where(eq(feed_follows.userId, userId))
    .orderBy(sql`${posts.published_at} DESC`)
    .limit(limit);

    return userPosts;
}