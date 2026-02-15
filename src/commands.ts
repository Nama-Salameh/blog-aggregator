import { readConfig, setUser } from "./config";
import { createUser, getUserByName, getUsers, resetUsers } from "./db/queries/users";
import { fetchFeed } from "./rssFeed";
import { createFeed, createFeedFollow, deleteFeedFollowByUserAndUrl, getFeedByUrl, getFeedFollowsForUser, getFeeds, parseDuration, scrapeFeeds } from "./db/queries/feed";
import { User } from "./schema.js";
import { getPostsForUser } from "./db/queries/posts";

export type commandHandler =(cmdName: string, ...args: string[]) => Promise<void>;
type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>;


export async function handlerLogin(cmdName: string, ...args: string[]) {
    if (args.length < 1) {
        throw new Error("a username is required.");
    }

    const name = args[0];
    const user = await getUserByName(name);

    if (!user) {
        throw new Error(`User with name "${name}" not found.`);
    }

    setUser(name);
    console.log("The user has been set");
}


export const handlerRegister = async (cmdName: string, ...args: string[]) => {
  const name = args[0];
  if (!name) throw new Error("Username is required for register");

  const existing = await getUserByName(name);
  if (existing) throw new Error(`User '${name}' already exists`);

  const user = await createUser(name);
  setUser(name);
  console.log(`User '${name}' created!`, user);
};

export const handlerReset: commandHandler = async (cmdName: string, ...args: string[]) => {
  try {
    await resetUsers();
    console.log("Database reset successful. All users removed.");
  } catch (error: any) {
    console.error("Database reset failed:", error.message || error);
    process.exit(1);
  }
};

export const handlerUsers: commandHandler = async (cmdName: string, ...args: string[]) => {
    const users = await getUsers();
    const config = readConfig();
    const currentUser = config.currentUserName;
    users.forEach((user) => {
        if (user.name === currentUser) {
            console.log(`* ${user.name} (current)`);
        } else {
            console.log(`* ${user.name}`);
        }
    });
};

function handleError(err: unknown) {
  console.error(
    `Error scraping feeds: ${err instanceof Error ? err.message : err}`,
  );
}

export async function handlerAgg(cmdName: string, ...args: string[]) {
  if (args.length !== 1) {
    throw new Error(`usage: ${cmdName} <time_between_reqs>`);
  }

  const timeArg = args[0];
  const timeBetweenRequests = parseDuration(timeArg);
  if (!timeBetweenRequests) {
    throw new Error(
      `invalid duration: ${timeArg} — use format 1h 30m 15s or 3500ms`,
    );
  }

  console.log(`Collecting feeds every ${timeArg}...`);

  // run the first scrape immediately
  scrapeFeeds().catch(handleError);

  const interval = setInterval(() => {
    scrapeFeeds().catch(handleError);
  }, timeBetweenRequests);

  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("Shutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
}


export const handlerAddFeed: UserCommandHandler = async (cmdName: string, user: User, ...args: string[]) => {
    if (args.length < 2) {
        throw new Error("Feed name and URL are required.");
    }
    const [name, url] = args;
    
    const feed = await createFeed(name, url, user.id);
    const follow = await createFeedFollow(user.id, feed.id);

    console.log(`Feed '${name}' added successfully! You are now following it.`);
}

export const handlerFeeds: commandHandler  = async () => {
    const feeds = await getFeeds();
    feeds.forEach((feed) => {
        console.log("Name:", feed.feedName);
        console.log("URL:", feed.feedUrl);
        console.log("User:", feed.userName);
        console.log("");
    });
}

export const handlerFollow: UserCommandHandler = async (cmdName: string, user: User, ...args: string[]) => {
    if (args.length < 1) {
        throw new Error("Feed ID is required to follow a feed.");
    }

    const [url] = args;

    const feed = await getFeedByUrl(url);
    if (!feed) {
        throw new Error(`Feed with URL '${url}' not found.`);
    }
    const follow = await createFeedFollow(user.id, feed.id);
    console.log(`You are now following the feed '${feed.name}'!`);
}

export const handlerFollowing: UserCommandHandler = async (cmdName: string, user: User) => {
    const follows = await getFeedFollowsForUser(user.id);

    for (const follow of follows) {
        console.log(follow.feedName);
    }
}

export const handlerUnfollow: UserCommandHandler = async (cmdName: string, user: User, ...args: string[]) => {
    if (args.length < 1) {
        throw new Error("Feed URL is required to unfollow a feed.");
    }
    const [url] = args;
    await deleteFeedFollowByUserAndUrl(user.id, url);
}

export const handlerBrowse: UserCommandHandler = async (cmdName: string, user: User, ...args: string[]) => {
    if (args.length < 1) {
        throw new Error("Feed URL is required to browse a feed.");
    }

    const limit = args[0] ? parseInt(args[0]) : 2;
    const posts = await getPostsForUser(user.id, limit);

    if([posts].length === 0) {
        console.log("No posts found for your followed feeds.");
        return;
    }

    posts.forEach((post) => {
        console.log("Title:", post.title);
        console.log("URL:", post.url);
        console.log("Description:", post.description);
        console.log("Published At:", post.publishedAt);
        console.log("");
    });
}


export const middlewareLoggedIn =
  (handler: UserCommandHandler): commandHandler =>
  async (cmdName: string, ...args: string[]) => {
    const config = readConfig();
    const userName = config.currentUserName;

    if (!userName) {
      throw new Error("No user is currently logged in.");
    }

    const user = await getUserByName(userName);

    if (!user) {
      throw new Error(`User ${userName} not found`);
    }

    await handler(cmdName, user, ...args);
  };



export type CommandsRegistry = {
    [cmdName: string]: commandHandler;
}


export function registerCommand(registry: CommandsRegistry, cmdName: string, handler: commandHandler) {
    registry[cmdName] = handler;
}

export async function runCommand(registry: CommandsRegistry, cmdName: string, ...args: string[]){
    const handler = registry[cmdName];

    if (!handler) {
        throw new Error(`Unknown command: ${cmdName}`);
    }

    await handler(cmdName, ...args);
}

