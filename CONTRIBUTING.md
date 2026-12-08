# Contributing

Thank you for contributing! There are some guidelines you should know.

This project adheres to the [SciActive Human Contribution Policy 2-NE](HUMAN-CONTRIBUTION-POLICY-2-NE.md).

First, let's get you started.

## Setting up Your Dev Environment

The first step is to fork the repo. Once you've got your own fork, check it out locally, install the dependencies, and build it:

```sh
git clone ssh://git@forge.sciactive.com:222/yourusername/nymphjs.git nymphjs
cd nymphjs
npm i
```

Once you make changes in one package, you can either build that package directly or build all packages with `npm run build` in the root directory, then the other packages will be aware of the changes.

Now you're set up. If the package-lock.json file is updated after setting up, feel free to reset those changes.

### Testing

When you need to test something that involves one of the bigger DBs, there are DB run scripts called `test:db:start` that will set up a DB running in a docker container in the MySQL and Postgres driver directories. You can start all of them with the `test:db:start` script in the root dir.

When you're ready to run all the tests, in a separate shell, bring up the test DBs.

```sh
npm run test:db:start
```

Once the DB container is running, you can run the `test` script in your main terminal.

```sh
npm run test
```

To stop the containers, don't use ctrl+C, instead run the `test:db:stop` script in another terminal window.

Once you're all done, in your main terminal.

```sh
npm run test:db:stop
```

#### Test Tilmeld Setup App

You can run `node packages/tilmeld-setup/test.mjs` to run a test Tilmeld Setup application available at [http://localhost:8080/user/](http://localhost:8080/user/).

## Committing Changes

Nymph.js uses Prettier to format code. You should use Prettier after you've edited a file before you commit it. You can set up your editor to run Prettier automatically when you save a file. Also, don't forget the Svelte Prettier plugin.

Nymph.js uses [conventional commits](https://www.conventionalcommits.org/en/v1.0.0/) for commit messages, and Husky will lint your commit messages when you commit. Please follow the conventional commits format for you commit messages. Please also provide meaningful, informative messages.

Once you've made your change, feel free to open a pull request.

Happy coding, and thanks again for contributing!
