import { CommandsRegistry, registerCommand, handlerLogin, runCommand, handlerRegister, handlerReset, handlerUsers, hadlerAgg, handlerAddFeed, handlerFeeds, handlerFollow, handlerFollowing, middlewareLoggedIn, handlerUnfollow, handlerBrowse} from "./commands.js";

async function main() {
    const registry:  CommandsRegistry = {};

    registerCommand(registry, "login", handlerLogin);
    registerCommand(registry, "register", handlerRegister);
    registerCommand(registry, "reset", handlerReset);
    registerCommand(registry, "users", handlerUsers);
    registerCommand(registry, "agg", hadlerAgg);
    registerCommand(registry, "feeds", handlerFeeds);
    registerCommand(
        registry,
        "addfeed",
        middlewareLoggedIn(handlerAddFeed)
    );

    registerCommand(
        registry,
        "follow",
        middlewareLoggedIn(handlerFollow)
    );

    registerCommand(
        registry,
        "following",
        middlewareLoggedIn(handlerFollowing)
    );
    registerCommand(
        registry,
        "unfollow",
        middlewareLoggedIn(handlerUnfollow)
    );
    registerCommand(
        registry,
        "browse",
        middlewareLoggedIn(handlerBrowse)
    );


    const argv = process.argv.slice(2);

    if (argv.length === 0) {
        console.error("Error: Not enough arguments were provided.");
        process.exit(1);
    }

    const [cmdName, ...args] = argv;

  try {
    await runCommand(registry, cmdName, ...args);
  } catch (error: any) {
    console.error("Error:", error.message || error);
    process.exit(1);
  }

  process.exit(0);
}

main();