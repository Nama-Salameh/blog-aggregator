import { XMLParser } from "fast-xml-parser";

export type RSSFeed = {
  channel: {
    title: string;
    link: string;
    description: string;
    item: RSSItem[];
  };
};

export type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

export async function fetchFeed(feedURL: string) {
    const response = await fetch(feedURL,
    { headers: { 'User-Agent': 'gator' } });

    const responseString = await response.text();

    const parser = new XMLParser();
    const parsed = parser.parse(responseString);

    if (!parsed.rss?.channel) {
        throw new Error("Invalid RSS feed");
    }

    const channel = parsed.rss.channel;

    if (!channel.title || !channel.link || !channel.description ) {
        throw new Error("Invalid RSS feed: missing required channel fields");
    }

    const items: RSSItem[] = [];

    if (channel.item) {
        const rawItems = Array.isArray(channel.item) ? channel.item : [channel.item];
        
        for (const item of rawItems) {
            if (item.title && item.link && item.description && item.pubDate) {
                items.push({
                title: item.title,
                link: item.link,
                description: item.description,
                pubDate: item.pubDate,
                });
            }
        }
    }

    return {
        channel: {
            title: channel.title,
            link: channel.link,
            description: channel.description,
            item: items,
        }
    } as RSSFeed;
}
