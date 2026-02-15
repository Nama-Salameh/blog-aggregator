import { Feed } from "src/schema.js";

export function printFeed(feed: Feed, user: any) {
  console.log("Feed added successfully!");
  console.log("ID:", feed.id);
  console.log("Created At:", feed.createdAt);
  console.log("Updated At:", feed.updatedAt);
  console.log("Name:", feed.name);
  console.log("URL:", feed.url);
  console.log("User:", user.name);
}