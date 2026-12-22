# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [1.2.1](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.2.0...v1.2.1) (2026-12-22)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-rc.2...v1.0.0) (2026-12-15)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-rc.2](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-rc.1...v1.0.0-rc.2) (2026-12-11)

### Bug Fixes

- add unsaved group as group owner to entities ([c75ca15](https://forge.sciactive.com/sciactive/nymphjs/commits/c75ca15c3fa8ed57c35dcab97dc88a7743be1a44))

# [1.0.0-rc.1](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.156...v1.0.0-rc.1) (2026-12-08)

### Features

- rename rest server to api server ([acd7760](https://forge.sciactive.com/sciactive/nymphjs/commits/acd77601d18869180650bf50f9c0703967ee1d15))

# [1.0.0-beta.156](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.155...v1.0.0-beta.156) (2026-12-04)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.155](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.154...v1.0.0-beta.155) (2026-12-03)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.154](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.153...v1.0.0-beta.154) (2026-12-03)

### Bug Fixes

- use correct string for names of hashes ([b024ed0](https://forge.sciactive.com/sciactive/nymphjs/commits/b024ed026b246369259671b3d1d67f06ac426ad9))

# [1.0.0-beta.153](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.152...v1.0.0-beta.153) (2026-11-20)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.152](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.151...v1.0.0-beta.152) (2026-11-20)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.151](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.150...v1.0.0-beta.151) (2026-11-19)

### Bug Fixes

- group creation on ldap users with domain in username ([e752799](https://forge.sciactive.com/sciactive/nymphjs/commits/e752799784a8288bb4ff39e99b1ad84b87fae95d))

# [1.0.0-beta.150](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.149...v1.0.0-beta.150) (2026-11-19)

### Bug Fixes

- use user filter in ldap searches ([e58f844](https://forge.sciactive.com/sciactive/nymphjs/commits/e58f844ef2ef45997ca41cf8e0818a63fb7e5d3a))

# [1.0.0-beta.149](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.148...v1.0.0-beta.149) (2026-11-18)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.148](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.147...v1.0.0-beta.148) (2026-11-17)

### Bug Fixes

- protect againt admins being issued valid user auth tokens through token revocation ([d9d10a9](https://forge.sciactive.com/sciactive/nymphjs/commits/d9d10a91a361ccff5a1392a5f68d57a0fb24525b))
- rate limit password recovery attempts ([c5bc898](https://forge.sciactive.com/sciactive/nymphjs/commits/c5bc89897af5b3e9ba8c15fd06bd924503c15096))

### Features

- add ldap user source, ldap authentication support ([f03f59f](https://forge.sciactive.com/sciactive/nymphjs/commits/f03f59f4a2c4e2f7124b4b8ba1dccb377c0112b0))
- make ldap support optional, fix listing methods in tilmeld, run register callbacks for ldap ([6a2fa58](https://forge.sciactive.com/sciactive/nymphjs/commits/6a2fa5809a0f6c8dcbe4c67007934be1cde2727a))

# [1.0.0-beta.147](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.146...v1.0.0-beta.147) (2026-11-11)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.146](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.145...v1.0.0-beta.146) (2026-11-10)

### Bug Fixes

- use lazy loading for tilmeld valibot properties ([b79d99c](https://forge.sciactive.com/sciactive/nymphjs/commits/b79d99cbe98fdf7bb4f40ed423ab3d9e01971812))

# [1.0.0-beta.145](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.144...v1.0.0-beta.145) (2026-11-07)

### Features

- added query data validation and incoming rest client data validation ([d6820b2](https://forge.sciactive.com/sciactive/nymphjs/commits/d6820b2cb905b951e716f9bb0d3a80744fc47dcc))
- migrate from joi to valibot ([b2e1cde](https://forge.sciactive.com/sciactive/nymphjs/commits/b2e1cde0b56af2c6b13114b43d8b1da549d1ada6))

# [1.0.0-beta.144](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.143...v1.0.0-beta.144) (2026-11-05)

### Bug Fixes

- handle null values in query options ([442bf87](https://forge.sciactive.com/sciactive/nymphjs/commits/442bf871cec50d39d4929ecbc18ff7f0cba539cf))
- use etype to check for user and group queries ([8f8c873](https://forge.sciactive.com/sciactive/nymphjs/commits/8f8c8736e9effeca49d5ea8e7768c776814e5f21))

# [1.0.0-beta.143](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.142...v1.0.0-beta.143) (2026-11-05)

### Bug Fixes

- don't instantiate entity just to check class ([2f00733](https://forge.sciactive.com/sciactive/nymphjs/commits/2f007334c954f9f23c3bc3f3ef5a4efafa5a3299))

# [1.0.0-beta.142](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.141...v1.0.0-beta.142) (2026-11-05)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.141](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.140...v1.0.0-beta.141) (2026-11-04)

### Bug Fixes

- client enabled group methods ([6145b80](https://forge.sciactive.com/sciactive/nymphjs/commits/6145b807cee1b02589c81278b569aa9a0731f752))

### Features

- change state transfer logic on client enabled methods ([9e16448](https://forge.sciactive.com/sciactive/nymphjs/commits/9e16448d96f4bcc18004cb24c443e232d030a042))

# [1.0.0-beta.140](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.139...v1.0.0-beta.140) (2026-11-04)

### Bug Fixes

- don't show account recovery secrets to admins ([07e0c35](https://forge.sciactive.com/sciactive/nymphjs/commits/07e0c359171a42492e931729fe9a691c8c33db4c))
- ensure original ac values are updated whenever data from the server is loaded ([e89aba3](https://forge.sciactive.com/sciactive/nymphjs/commits/e89aba336a259d4c05d6d6eb46e2f7eafc3d4b07))
- properly await delete permission check ([85b2b57](https://forge.sciactive.com/sciactive/nymphjs/commits/85b2b57a3aba4fc3a5f91586e4bce3921bb32abc))

### Features

- make domain admin an ability that can be inherited ([5b5a219](https://forge.sciactive.com/sciactive/nymphjs/commits/5b5a2190ccc0b59638130e456fc063bd59df1e82))

# [1.0.0-beta.139](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.138...v1.0.0-beta.139) (2026-11-03)

### Bug Fixes

- ability checks on incoming abilities ([361222a](https://forge.sciactive.com/sciactive/nymphjs/commits/361222aef87bdeed0478bc91aa9528947e10c0e1))
- don't allow implicit infinite recursion in wakeAll ([ba7d52e](https://forge.sciactive.com/sciactive/nymphjs/commits/ba7d52eb0837010cc44df1b42830896c801bad09))
- ensure query callbacks run on all qrefs and can alter selectors ([8e6c148](https://forge.sciactive.com/sciactive/nymphjs/commits/8e6c14851b116380e5d2b3cd5454e2b497a04f65))
- lock switch tokens to user who created them, implement in pubsub ([f64ec25](https://forge.sciactive.com/sciactive/nymphjs/commits/f64ec25226680f3f398d6b8370b850188f3dabe0))
- only renew auth tokens on revocation if it's done by the user ([6271a5e](https://forge.sciactive.com/sciactive/nymphjs/commits/6271a5e6b43e42bb7333155a06f110ca0070a7dc))
- prevent race condition creating two admin accounts as first accounts ([30c0d4e](https://forge.sciactive.com/sciactive/nymphjs/commits/30c0d4e03aeee166f59330c570d215ccd42ad5bb))
- set email change date for cancel email change link ([e35aeb9](https://forge.sciactive.com/sciactive/nymphjs/commits/e35aeb9fc1238cd53092c3dbe08c18df80199f11))
- validate that an auth token is not a switch token and vice versa ([ca098cd](https://forge.sciactive.com/sciactive/nymphjs/commits/ca098cd611d8e1480c4ca21b308393a976583c47))

### Features

- use scrypt for password hashing ([ed76327](https://forge.sciactive.com/sciactive/nymphjs/commits/ed76327d71a9ef31421f10f4f2ed219b954fc2d9))

# [1.0.0-beta.138](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.137...v1.0.0-beta.138) (2026-11-01)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.137](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.136...v1.0.0-beta.137) (2026-11-01)

### Bug Fixes

- check expiration and revocation on tokens in pububs ([221475f](https://forge.sciactive.com/sciactive/nymphjs/commits/221475f1da72e20427e6fc0c4a4869a40b097165))
- clear session when user gives no auth token ([3564fa3](https://forge.sciactive.com/sciactive/nymphjs/commits/3564fa303c11debfa16285de46edcae89132491a))
- protect user and group built in queries from using search restricted data ([f014044](https://forge.sciactive.com/sciactive/nymphjs/commits/f014044e159b008a67cb5328e01f4d1d66a51db1))
- use the same code path for rest and pubsub to extract jwt ([22cd085](https://forge.sciactive.com/sciactive/nymphjs/commits/22cd085ff23c46a9d55c0ce2d9810672abca74c9))

# [1.0.0-beta.136](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.135...v1.0.0-beta.136) (2026-10-31)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.135](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.134...v1.0.0-beta.135) (2026-10-31)

### Bug Fixes

- don't allow delete by id when entity returns null ([841eb1d](https://forge.sciactive.com/sciactive/nymphjs/commits/841eb1d5b57a6bdec5f0070e1746c8aa8bc552db))

# [1.0.0-beta.134](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.133...v1.0.0-beta.134) (2026-10-29)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.133](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.132...v1.0.0-beta.133) (2026-10-28)

### Features

- remove necessity for data prop inside entities ([34e13f5](https://forge.sciactive.com/sciactive/nymphjs/commits/34e13f57375e82ab9677c6fd42ecc433333e0d22))

# [1.0.0-beta.132](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.131...v1.0.0-beta.132) (2026-10-26)

### Bug Fixes

- entity cache was never actually used ([1e8ef9b](https://forge.sciactive.com/sciactive/nymphjs/commits/1e8ef9bb95119faec448694b511f48ea6efdbb64))

# [1.0.0-beta.131](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.130...v1.0.0-beta.131) (2026-10-20)

### Features

- return proxy from places that should, throw errors from proxy on sleeping entity in client ([50d0b56](https://forge.sciactive.com/sciactive/nymphjs/commits/50d0b56fe4ef4fd9aed076ae82c81368ff4c8adb))

# [1.0.0-beta.130](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.129...v1.0.0-beta.130) (2026-10-09)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.129](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.128...v1.0.0-beta.129) (2026-10-05)

### Features

- migrate to built in node sqlite, target es2024 ([d7c78c0](https://forge.sciactive.com/sciactive/nymphjs/commits/d7c78c06072d785b228ff790eb005ab4f84529e9))

# [1.0.0-beta.128](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.127...v1.0.0-beta.128) (2026-09-29)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.127](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.126...v1.0.0-beta.127) (2026-09-24)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.126](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.125...v1.0.0-beta.126) (2026-09-24)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.125](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.124...v1.0.0-beta.125) (2026-09-24)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.124](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.123...v1.0.0-beta.124) (2026-09-24)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.123](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.122...v1.0.0-beta.123) (2026-09-23)

### Bug Fixes

- additional security check, delete disabled descendant groups on delete, clean up ([ee9a287](https://forge.sciactive.com/sciactive/nymphjs/commits/ee9a287a3b89f21ca0ab501df22243f07b1af167))

### Features

- use transaction helper and transactional decorator in tilmeld entities ([3f1e6eb](https://forge.sciactive.com/sciactive/nymphjs/commits/3f1e6eb12e44b79db243fb68b6a9563d177e9b47))

# [1.0.0-beta.122](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.121...v1.0.0-beta.122) (2026-09-22)

### Bug Fixes

- issues causing failing tests and update other tests ([f249bb9](https://forge.sciactive.com/sciactive/nymphjs/commits/f249bb97cfd9edb5559c11c2c1e6c1c8a07af7d8))

### Features

- add generic setNymph on Entity class ([eec2120](https://forge.sciactive.com/sciactive/nymphjs/commits/eec21203a636d18533a9e5e8a46a5765a73d2720))
- auth and ability decorators, finish tests for decorators and helpers ([dc48712](https://forge.sciactive.com/sciactive/nymphjs/commits/dc48712d4470d3aeadbd59befbc170d7ccce9cdf))
- save and delete now throw on errors instead of returning false, refresh throws on db errors ([536db88](https://forge.sciactive.com/sciactive/nymphjs/commits/536db8804ac515cd3e1e9c30b104f674e267916a))

# [1.0.0-beta.121](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.120...v1.0.0-beta.121) (2026-09-17)

### Bug Fixes

- improve transaction creation on root instance, move tilmeld entity tests to exported artifacts ([9f48d27](https://forge.sciactive.com/sciactive/nymphjs/commits/9f48d279c2fba9ae188e52fe996f50e58a39d4a7))

# [1.0.0-beta.120](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.119...v1.0.0-beta.120) (2026-09-01)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.119](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.118...v1.0.0-beta.119) (2026-08-25)

### Features

- limit concurrent queries in postgres transactions to one at a time ([796a41b](https://forge.sciactive.com/sciactive/nymphjs/commits/796a41b128912d61ea4390f556476f9e7b6f3865))

# [1.0.0-beta.118](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.117...v1.0.0-beta.118) (2026-08-24)

### Features

- update packages and migrate to ts7 ([c1b8eb5](https://forge.sciactive.com/sciactive/nymphjs/commits/c1b8eb5f7dd68436759f8d7b94bc9622511e71fd))

# [1.0.0-beta.117](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.116...v1.0.0-beta.117) (2026-04-21)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.116](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.115...v1.0.0-beta.116) (2026-04-08)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.115](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.114...v1.0.0-beta.115) (2026-04-06)

### Bug Fixes

- don't export test things in indexes ([ba04bf6](https://forge.sciactive.com/sciactive/nymphjs/commits/ba04bf60a71c7acd0cfc719c92be10396f488875))

# [1.0.0-beta.114](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.113...v1.0.0-beta.114) (2026-04-06)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.113](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.112...v1.0.0-beta.113) (2026-04-03)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.112](https://forge.sciactive.com/sciactive/nymphjs/compare/v1.0.0-beta.111...v1.0.0-beta.112) (2026-04-03)

### Features

- add acRequest query option ([600b617](https://forge.sciactive.com/sciactive/nymphjs/commits/600b617692b7ba0824e6ee91c0c9f9c29156fbe3))

# [1.0.0-beta.111](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.110...v1.0.0-beta.111) (2026-03-10)

### Bug Fixes

- ac arrays being added to users and groups ([1f00ce2](https://github.com/sciactive/nymphjs/commit/1f00ce2ef104c8b80ccdcc25f4f1ea0f7f8d476e))

# [1.0.0-beta.110](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.109...v1.0.0-beta.110) (2026-02-23)

### Features

- use the new access control columns in queries instead of data rows ([f3a2be2](https://github.com/sciactive/nymphjs/commit/f3a2be2c3ca37fa33499f3353a0862f64f2f32f2))

# [1.0.0-beta.109](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.108...v1.0.0-beta.109) (2026-02-15)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.108](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.107...v1.0.0-beta.108) (2026-02-15)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.107](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.106...v1.0.0-beta.107) (2026-02-13)

### Features

- move HttpError to nymph package to fix circular dependency ([ef8876e](https://github.com/sciactive/nymphjs/commit/ef8876e7dc2ad398038d66d324bf4c65227de681))
- update packages and fix all new issues ([0e9d17c](https://github.com/sciactive/nymphjs/commit/0e9d17c6e2db12c11bdfb559031719c1b52b5fa1))

# [1.0.0-beta.106](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.105...v1.0.0-beta.106) (2025-12-05)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.105](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.104...v1.0.0-beta.105) (2025-12-04)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.104](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.103...v1.0.0-beta.104) (2025-12-01)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.103](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.102...v1.0.0-beta.103) (2025-11-30)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.102](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.101...v1.0.0-beta.102) (2025-11-29)

### Bug Fixes

- don't add non language user data to tokens tables ([1be9193](https://github.com/sciactive/nymphjs/commit/1be919392d31511f5ba022fe4dda9ee8ad5d610c))

# [1.0.0-beta.101](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.100...v1.0.0-beta.101) (2025-11-29)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.100](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.99...v1.0.0-beta.100) (2025-11-29)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.99](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.98...v1.0.0-beta.99) (2025-11-26)

### Bug Fixes

- refresh user and group before user delete ([dee2444](https://github.com/sciactive/nymphjs/commit/dee2444d99a187e9a90c98fe514eb6a8d4fbb7fd))
- update tokenizer and fix issue with tilmeld test ([1df81fd](https://github.com/sciactive/nymphjs/commit/1df81fdeab2c639dc669bd92c09faa220bb9a6ff))

# [1.0.0-beta.98](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.97...v1.0.0-beta.98) (2025-10-24)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.97](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.96...v1.0.0-beta.97) (2025-10-04)

### Bug Fixes

- add missing rollback ([8763ecb](https://github.com/sciactive/nymphjs/commit/8763ecbc0ad2bfa9ac302c9e72262e45f8383548))

# [1.0.0-beta.96](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.95...v1.0.0-beta.96) (2025-09-01)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.95](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.94...v1.0.0-beta.95) (2025-08-30)

### Features

- add a delay when a login attempt fails ([93e6d3f](https://github.com/sciactive/nymphjs/commit/93e6d3f79a077b102b04fd1155ffd1b81cf262e1))

# [1.0.0-beta.94](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.93...v1.0.0-beta.94) (2025-08-25)

### Features

- add returnNullOnNotFound client option, and some tilmeld domain checks ([20c0207](https://github.com/sciactive/nymphjs/commit/20c0207ef537a948f84f830f1db88d207e1c386b))

# [1.0.0-beta.93](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.92...v1.0.0-beta.93) (2025-08-16)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.92](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.91...v1.0.0-beta.92) (2025-04-06)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.91](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.90...v1.0.0-beta.91) (2025-03-07)

### Features

- add callbacks for user and group save and delete ([8119127](https://github.com/sciactive/nymphjs/commit/81191276fe1884e5ee65f41815fc72a23cf1e2f2))

# [1.0.0-beta.90](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.89...v1.0.0-beta.90) (2025-02-09)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.89](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.88...v1.0.0-beta.89) (2025-02-09)

### Bug Fixes

- use guaranteed guid in references, update generated primary group code ([5f22f8a](https://github.com/sciactive/nymphjs/commit/5f22f8a9c71f373251cd4946c465fa29b86d91e7))

# [1.0.0-beta.88](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.87...v1.0.0-beta.88) (2025-01-30)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.87](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.86...v1.0.0-beta.87) (2025-01-20)

### Features

- deprecate node client and allow multiple client instances to each log in own users ([17b42f4](https://github.com/sciactive/nymphjs/commit/17b42f449f2355a3ce896b8e86a47edd660e9277))

# [1.0.0-beta.86](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.85...v1.0.0-beta.86) (2024-12-28)

### Features

- add domain support ([c965008](https://github.com/sciactive/nymphjs/commit/c96500811a4d64ab4e80eca6acdfbfdfae1de076))

# [1.0.0-beta.85](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.84...v1.0.0-beta.85) (2024-12-27)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.84](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.83...v1.0.0-beta.84) (2024-12-21)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.83](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.82...v1.0.0-beta.83) (2024-12-20)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.82](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.81...v1.0.0-beta.82) (2024-12-15)

### Features

- migrate to es modules, upgrade all packages, migrate to Svelte 5 ([3f2b9e5](https://github.com/sciactive/nymphjs/commit/3f2b9e517b39934eddce66601d7fc747fbf3f9e6))

# [1.0.0-beta.81](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.80...v1.0.0-beta.81) (2024-09-28)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.80](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.79...v1.0.0-beta.80) (2024-09-28)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.79](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.78...v1.0.0-beta.79) (2024-09-28)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.78](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.77...v1.0.0-beta.78) (2024-09-27)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.77](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.76...v1.0.0-beta.77) (2024-09-26)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.76](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.75...v1.0.0-beta.76) (2024-09-25)

### Features

- add info level logging and log queries at this level ([afad941](https://github.com/sciactive/nymphjs/commit/afad941f46c4e594f0981de6443e4dd0b9ffdf4c))

# [1.0.0-beta.75](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.74...v1.0.0-beta.75) (2024-09-24)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.74](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.73...v1.0.0-beta.74) (2024-09-21)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.73](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.72...v1.0.0-beta.73) (2024-09-20)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.72](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.71...v1.0.0-beta.72) (2024-09-20)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.71](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.70...v1.0.0-beta.71) (2024-09-20)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.70](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.69...v1.0.0-beta.70) (2024-09-20)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.69](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.68...v1.0.0-beta.69) (2024-09-19)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.68](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.67...v1.0.0-beta.68) (2024-09-19)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.67](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.66...v1.0.0-beta.67) (2024-09-03)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.66](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.65...v1.0.0-beta.66) (2024-08-06)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.65](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.64...v1.0.0-beta.65) (2024-08-05)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.64](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.63...v1.0.0-beta.64) (2024-08-04)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.63](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.62...v1.0.0-beta.63) (2024-06-18)

### Bug Fixes

- undo ts compilation to module change ([84be6d4](https://github.com/sciactive/nymphjs/commit/84be6d434be29f8afd53907d15be2eb77d1736ce))

### Features

- export data iterator ([b86aa19](https://github.com/sciactive/nymphjs/commit/b86aa19fc77d744b5a683046dfb697fc4746df5c))

# [1.0.0-beta.62](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.61...v1.0.0-beta.62) (2024-06-15)

### Bug Fixes

- assign generated and default groups to users created through admin app ([7ea0baa](https://github.com/sciactive/nymphjs/commit/7ea0baaf3a2c1285a63ee95ec153f38c169af6b6))

### Features

- use unique constraint to guarantee username, groupname, and email uniqueness ([eff5cc4](https://github.com/sciactive/nymphjs/commit/eff5cc43fbbf31e66ede17f42d38de07a0344ede))

# [1.0.0-beta.61](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.60...v1.0.0-beta.61) (2024-06-14)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.60](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.59...v1.0.0-beta.60) (2024-06-14)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.59](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.58...v1.0.0-beta.59) (2024-06-14)

### Features

- add uniqueness constraint feature, refactor some types ([8133d32](https://github.com/sciactive/nymphjs/commit/8133d32b2c04907182dca2e9171b8217ed1b57e4))

# [1.0.0-beta.58](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.57...v1.0.0-beta.58) (2024-06-12)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.57](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.56...v1.0.0-beta.57) (2024-06-12)

### Features

- add debug logs to tilmeld ([52dfc26](https://github.com/sciactive/nymphjs/commit/52dfc26f41401b5fe17807158d79e8ccba3ed280))

# [1.0.0-beta.56](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.55...v1.0.0-beta.56) (2024-06-11)

### Bug Fixes

- use HttpError in tilmeld ([13893d5](https://github.com/sciactive/nymphjs/commit/13893d5b27f8540c1ed6a8d75a39ce6e0c638b93))

### Features

- allow connections where tokens are not renewed ([39071a5](https://github.com/sciactive/nymphjs/commit/39071a545644075190bd8213be25e0a0c46d2b5d))

# [1.0.0-beta.55](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.54...v1.0.0-beta.55) (2024-05-26)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.54](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.53...v1.0.0-beta.54) (2024-05-26)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.53](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.52...v1.0.0-beta.53) (2024-05-26)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.52](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.51...v1.0.0-beta.52) (2024-05-25)

### Bug Fixes

- support setup app and users and groups when userFields is limited ([20e25a2](https://github.com/sciactive/nymphjs/commit/20e25a2bcc35f96b3146fd9d973e34083a85f854))

# [1.0.0-beta.51](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.50...v1.0.0-beta.51) (2024-04-12)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.50](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.49...v1.0.0-beta.50) (2024-04-08)

### Bug Fixes

- run beforeRegister callbacks within the registration transaction ([0c50329](https://github.com/sciactive/nymphjs/commit/0c503299d8bee5bba323e23e34583b9b59823af5))

# [1.0.0-beta.49](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.48...v1.0.0-beta.49) (2024-03-04)

### Bug Fixes

- change some jwt defaults and fix nbf date ([cff5f38](https://github.com/sciactive/nymphjs/commit/cff5f38da6c1624b3fc27655e3601f409f8b86c2))

# [1.0.0-beta.48](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.47...v1.0.0-beta.48) (2023-11-10)

### Bug Fixes

- avoid trying to roll back a transaction twice ([e26ef31](https://github.com/sciactive/nymphjs/commit/e26ef312b617edcc715c81e7f92875dfaa7a904a))

# [1.0.0-beta.47](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.46...v1.0.0-beta.47) (2023-11-10)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.46](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.45...v1.0.0-beta.46) (2023-08-29)

### Bug Fixes

- secure cookies ([85d3ca4](https://github.com/sciactive/nymphjs/commit/85d3ca49f9ecdcdbaf68fee6639c3e77a4aeb109))

### Features

- add minimum username length ([fcb317a](https://github.com/sciactive/nymphjs/commit/fcb317ad8f758a89b1b24f377b506e8a38f9ad41))
- enable tilmeld admins to remove totp secret from users ([18455b3](https://github.com/sciactive/nymphjs/commit/18455b3edbbfa1188f8cf317438bbfa028ba8f47))

# [1.0.0-beta.45](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.44...v1.0.0-beta.45) (2023-07-17)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.44](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.43...v1.0.0-beta.44) (2023-07-13)

### Bug Fixes

- wake before gatekeeper check ([1b7e985](https://github.com/sciactive/nymphjs/commit/1b7e985c41bd758c478503b9e51efcc2df5e6a91))

# [1.0.0-beta.43](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.42...v1.0.0-beta.43) (2023-07-12)

### Bug Fixes

- update calls to gatekeeper to not use await ([ad36172](https://github.com/sciactive/nymphjs/commit/ad361725b67054aeb9e8e1c1a221c8e150a2c737))

# [1.0.0-beta.42](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.41...v1.0.0-beta.42) (2023-07-12)

### Features

- make fillSession async so that gatekeeper can be sync ([fb6def4](https://github.com/sciactive/nymphjs/commit/fb6def45cd031516c9bcd3438f905e2ff881707b))

# [1.0.0-beta.41](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.40...v1.0.0-beta.41) (2023-07-12)

### Features

- remove synchronous database queries ([b579fb2](https://github.com/sciactive/nymphjs/commit/b579fb2eacd96cdd1b386a62c5c00cdbb2438f6e))
- rewrite server side async api to match client side api ([9c537a8](https://github.com/sciactive/nymphjs/commit/9c537a8be49e9b989af0822a4c2236e8c2d20f87))

# [1.0.0-beta.40](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.39...v1.0.0-beta.40) (2023-07-10)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.39](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.38...v1.0.0-beta.39) (2023-07-09)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.38](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.37...v1.0.0-beta.38) (2023-07-09)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.37](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.36...v1.0.0-beta.37) (2023-07-09)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.36](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.35...v1.0.0-beta.36) (2023-07-09)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.35](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.34...v1.0.0-beta.35) (2023-06-14)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.34](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.33...v1.0.0-beta.34) (2023-05-13)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.33](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.32...v1.0.0-beta.33) (2023-05-13)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.32](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.31...v1.0.0-beta.32) (2023-05-13)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.31](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.30...v1.0.0-beta.31) (2023-05-12)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.30](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.29...v1.0.0-beta.30) (2023-05-12)

### Features

- allow providing getEntityClass with a class instead of string ([ecd64c1](https://github.com/sciactive/nymphjs/commit/ecd64c1bf92e3657889613b76bcc46652f371ead))

# [1.0.0-beta.29](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.28...v1.0.0-beta.29) (2023-05-08)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.28](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.27...v1.0.0-beta.28) (2023-05-05)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.27](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.26...v1.0.0-beta.27) (2023-05-04)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.26](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.25...v1.0.0-beta.26) (2023-05-04)

### Features

- update packages and migrate to mysql2 ([72ad611](https://github.com/sciactive/nymphjs/commit/72ad611bd2bf7bf85c3ba8a3486503d9b50c49d6))

# [1.0.0-beta.25](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.24...v1.0.0-beta.25) (2023-05-04)

### Bug Fixes

- tilmeld uses wrong class when cloned with user ([059c2ce](https://github.com/sciactive/nymphjs/commit/059c2cedf1b07b9681e87c240eb36723a4581918))

# [1.0.0-beta.24](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.23...v1.0.0-beta.24) (2023-05-02)

### Bug Fixes

- fill session after setting current user clone ([7bae7cf](https://github.com/sciactive/nymphjs/commit/7bae7cf1bf236b8efc00cb7b5ed53cd21f1370c7))

# [1.0.0-beta.23](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.22...v1.0.0-beta.23) (2023-05-02)

### Bug Fixes

- rare case where currentUser isn't corrent ([97f233a](https://github.com/sciactive/nymphjs/commit/97f233a5fcfd4b97dd282562b0c99097ac3ef41d))

# [1.0.0-beta.22](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.21...v1.0.0-beta.22) (2023-05-01)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.21](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.20...v1.0.0-beta.21) (2023-05-01)

### Features

- add totp two factor authentication ([cc9f8ed](https://github.com/sciactive/nymphjs/commit/cc9f8edb183271fa7f51e4b182b876efb8fa0f8d))

# [1.0.0-beta.20](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.19...v1.0.0-beta.20) (2023-04-30)

### Features

- let the user revoke all current auth tokens ([63af3b9](https://github.com/sciactive/nymphjs/commit/63af3b9a31c6c221ab40c2c8a69231675f4634a2))

# [1.0.0-beta.19](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.18...v1.0.0-beta.19) (2023-04-29)

### Bug Fixes

- some type issues ([ee69d5d](https://github.com/sciactive/nymphjs/commit/ee69d5d73361dacda5745d697df18fafd47810bc))

# [1.0.0-beta.18](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.17...v1.0.0-beta.18) (2023-04-27)

### Bug Fixes

- small type issues ([b91579c](https://github.com/sciactive/nymphjs/commit/b91579c9c1e96500d903332648f5a93c9a7e7d9b))

### Features

- add enforceTilmeld function ([130faf1](https://github.com/sciactive/nymphjs/commit/130faf151dcdfbfacd6814833868907dca037d24))
- add the ability to switch to a user without their password ([ca4466a](https://github.com/sciactive/nymphjs/commit/ca4466af1704d68905ac087350a8cf151c1072d9))
- forbid modifying ac props from client ([f9e896f](https://github.com/sciactive/nymphjs/commit/f9e896f6c57b08ae100bc50d33a0234b6a431333))
- remove access control bypass for sysadmins and ownerless entities, no longer needed ([345bbf4](https://github.com/sciactive/nymphjs/commit/345bbf4fd78a8f9d6d01fd0be8337854a1277ce6))

# [1.0.0-beta.17](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.16...v1.0.0-beta.17) (2023-04-24)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.16](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.15...v1.0.0-beta.16) (2023-03-31)

### Features

- add ability to tell tilmeld to log in a specific user during authentication ([922e145](https://github.com/sciactive/nymphjs/commit/922e1452adae44bed2aa9655be16e19796acb39b))
- username check callback ([372e95c](https://github.com/sciactive/nymphjs/commit/372e95c39664c0d718e497ec1b09426e7cfa8862))

# [1.0.0-beta.15](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.14...v1.0.0-beta.15) (2023-03-23)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.14](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.13...v1.0.0-beta.14) (2023-03-17)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.13](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.12...v1.0.0-beta.13) (2023-03-16)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.12](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.11...v1.0.0-beta.12) (2023-03-04)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.11](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.10...v1.0.0-beta.11) (2023-02-27)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.10](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.9...v1.0.0-beta.10) (2023-01-19)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.9](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.8...v1.0.0-beta.9) (2023-01-09)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.8](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.7...v1.0.0-beta.8) (2023-01-09)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.7](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.6...v1.0.0-beta.7) (2023-01-05)

### Bug Fixes

- sqlite transaction returns wrong instance of nymph if it has been cloned ([b278c76](https://github.com/sciactive/nymphjs/commit/b278c7633722cb1cca7a941187ae2f1ff8ebdc7b))

# [1.0.0-beta.6](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.5...v1.0.0-beta.6) (2023-01-05)

### Bug Fixes

- extend class with correct nymph property when added to instance ([1d63f45](https://github.com/sciactive/nymphjs/commit/1d63f457c16de852322d81fd9fdc25e3eb841c8d))

### Features

- addEntityClass now returns the new class, which is required to use the class ([e752c3e](https://github.com/sciactive/nymphjs/commit/e752c3e50796656bdea8f8525932ede07c8a5378))

# [1.0.0-beta.5](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.4...v1.0.0-beta.5) (2022-11-24)

### Bug Fixes

- correctly check for system admin ability in incoming data ([e777902](https://github.com/sciactive/nymphjs/commit/e77790260bd7ca5331a9d1923dc7d4f3281749dc))

# [1.0.0-beta.4](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.3...v1.0.0-beta.4) (2022-11-23)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-beta.3](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.2...v1.0.0-beta.3) (2022-11-21)

### Bug Fixes

- don't run query callbacks asynchronously ([02ab89d](https://github.com/sciactive/nymphjs/commit/02ab89d174d6dd366e417d070672587937b4d4b3))

# [1.0.0-beta.2](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.1...v1.0.0-beta.2) (2022-11-21)

### Features

- migrate all callbacks to async so errors are properly caught ([7dc8241](https://github.com/sciactive/nymphjs/commit/7dc82411eab381ad81ece044d0998b0c0707749c))

# [1.0.0-beta.1](https://github.com/sciactive/nymphjs/compare/v1.0.0-beta.0...v1.0.0-beta.1) (2022-11-21)

### Bug Fixes

- adjust typescript targets to output node 16 code ([36f15a6](https://github.com/sciactive/nymphjs/commit/36f15a601362ed54f4465ef6527402c026bbcf61))

# [1.0.0-beta.0](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.43...v1.0.0-beta.0) (2022-11-16)

### Features

- update packages and fix issues, new guid package to use latest esm nanoid ([fd66aab](https://github.com/sciactive/nymphjs/commit/fd66aab465e6b1d83f4238bb16bc88d851ef5e92))

# [1.0.0-alpha.43](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.42...v1.0.0-alpha.43) (2022-03-07)

### Features

- allow custom email config on system emails ([b8f22bb](https://github.com/sciactive/nymphjs/commit/b8f22bb4c5420664ccff6bda754d5bd83be9b625))

# [1.0.0-alpha.42](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.41...v1.0.0-alpha.42) (2022-03-06)

### Bug Fixes

- attempt to fix failure again ([0f3c071](https://github.com/sciactive/nymphjs/commit/0f3c0717c881cec2b69f96cab53bb9543d46e604))

# [1.0.0-alpha.41](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.40...v1.0.0-alpha.41) (2022-03-06)

### Bug Fixes

- attempt to fix transaction failure with azure mysql ([b5f3c8d](https://github.com/sciactive/nymphjs/commit/b5f3c8dcde684c7589c2de592d415ab4561fc002))

# [1.0.0-alpha.40](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.39...v1.0.0-alpha.40) (2022-03-05)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.39](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.38...v1.0.0-alpha.39) (2022-03-05)

### Bug Fixes

- tilmeld after registration callbacks don't have login info ([1e98a9b](https://github.com/sciactive/nymphjs/commit/1e98a9b337e359763bc9baf290463e6da0373efe))

# [1.0.0-alpha.38](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.37...v1.0.0-alpha.38) (2022-02-10)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.37](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.36...v1.0.0-alpha.37) (2022-02-02)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.36](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.35...v1.0.0-alpha.36) (2022-01-26)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.35](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.34...v1.0.0-alpha.35) (2022-01-19)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.34](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.33...v1.0.0-alpha.34) (2022-01-08)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.33](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.32...v1.0.0-alpha.33) (2022-01-08)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.32](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.31...v1.0.0-alpha.32) (2022-01-08)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.31](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.30...v1.0.0-alpha.31) (2022-01-08)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.30](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.29...v1.0.0-alpha.30) (2022-01-07)

### Features

- await for callbacks on registration ([d1e2f03](https://github.com/sciactive/nymphjs/commit/d1e2f03f3c8e03e6fd7cef892eda61e9d222e1fc))

# [1.0.0-alpha.29](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.28...v1.0.0-alpha.29) (2022-01-07)

### Features

- add additionalData in register and login data ([b906cd6](https://github.com/sciactive/nymphjs/commit/b906cd66715098019ca55c3562de72cbf7669ca7))

# [1.0.0-alpha.28](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.27...v1.0.0-alpha.28) (2022-01-07)

### Features

- add callbacks for user registration, login, and logout ([0dd621e](https://github.com/sciactive/nymphjs/commit/0dd621e85d082b9a753cafae16a120620b41164e))

# [1.0.0-alpha.27](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.26...v1.0.0-alpha.27) (2022-01-05)

### Features

- update smui to latest versions ([7ed7bd3](https://github.com/sciactive/nymphjs/commit/7ed7bd34d01a155c7001a2671de25ef2f3363682))

# [1.0.0-alpha.26](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.25...v1.0.0-alpha.26) (2021-12-30)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.25](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.24...v1.0.0-alpha.25) (2021-12-30)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.24](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.23...v1.0.0-alpha.24) (2021-12-30)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.23](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.22...v1.0.0-alpha.23) (2021-12-30)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.22](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.21...v1.0.0-alpha.22) (2021-12-14)

### Features

- update smui to latest versions ([912873b](https://github.com/sciactive/nymphjs/commit/912873b863d1ae5d51c359a3c0558bff38ce85cd))

# [1.0.0-alpha.21](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.20...v1.0.0-alpha.21) (2021-11-29)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.20](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.19...v1.0.0-alpha.20) (2021-11-24)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.19](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.18...v1.0.0-alpha.19) (2021-11-18)

### Features

- update smui and other packages to latest versions ([2465340](https://github.com/sciactive/nymphjs/commit/24653400d887bc04c41c3c4ee0c73ce2f2289e0d))

# [1.0.0-alpha.18](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.17...v1.0.0-alpha.18) (2021-11-09)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.17](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.16...v1.0.0-alpha.17) (2021-10-14)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.16](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.15...v1.0.0-alpha.16) (2021-10-14)

### Bug Fixes

- don't ignore built files in npm packages ([7d688db](https://github.com/sciactive/nymphjs/commit/7d688dbec362f1f71fb451a1d0dbcaecc15d99fc))

# [1.0.0-alpha.15](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.14...v1.0.0-alpha.15) (2021-10-14)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.14](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.13...v1.0.0-alpha.14) (2021-10-14)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.13](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.12...v1.0.0-alpha.13) (2021-10-14)

### Bug Fixes

- tilmeld not adding permission checks correctly ([ddeb3d1](https://github.com/sciactive/nymphjs/commit/ddeb3d155af971a89fb1403c34530826448af2b8))

# [1.0.0-alpha.12](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.11...v1.0.0-alpha.12) (2021-10-13)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.11](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.10...v1.0.0-alpha.11) (2021-10-13)

**Note:** Version bump only for package @nymphjs/tilmeld

# [1.0.0-alpha.10](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.9...v1.0.0-alpha.10) (2021-10-12)

### Bug Fixes

- tilmeld permission checks ([ec8c585](https://github.com/sciactive/nymphjs/commit/ec8c5858c8d3d380cfdb76f606c63475d22d7842))

# [1.0.0-alpha.9](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.8...v1.0.0-alpha.9) (2021-10-12)

### Bug Fixes

- data protection was using the same array instances ([d456e61](https://github.com/sciactive/nymphjs/commit/d456e61be316b9abe7fb391b232412222e7d748f))

# [1.0.0-alpha.8](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.7...v1.0.0-alpha.8) (2021-10-12)

### Bug Fixes

- server not running potentially important delete functions ([ce7521d](https://github.com/sciactive/nymphjs/commit/ce7521d89ca655f72f6842abf25c2817ce7b1513))

# [1.0.0-alpha.7](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.6...v1.0.0-alpha.7) (2021-10-05)

### Bug Fixes

- tilmeld group check on entities ([d55c43b](https://github.com/sciactive/nymphjs/commit/d55c43b16dde9a7a88c347db542987f0df9553d6))

# [1.0.0-alpha.6](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.5...v1.0.0-alpha.6) (2021-10-05)

### Bug Fixes

- tilmeld instance in access control functions ([7965df8](https://github.com/sciactive/nymphjs/commit/7965df8ea8cbbad7efa77ce8fe8b0f3061ac3c44))

# [1.0.0-alpha.5](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.4...v1.0.0-alpha.5) (2021-09-30)

### Features

- provide Joi prop checks for Nymph and Tilmeld as exports ([8180861](https://github.com/sciactive/nymphjs/commit/8180861c6631f7fd25a2d2a3c57924b8f4147cf3))

# [1.0.0-alpha.4](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.3...v1.0.0-alpha.4) (2021-09-27)

### Features

- gate UIDs on Tilmeld with config and abilities ([99a9141](https://github.com/sciactive/nymphjs/commit/99a9141cc92fe3d1ad68d21e42de4e9b5493e4d9))
- use new instances of nymph for server and pubsub requests ([0c18fab](https://github.com/sciactive/nymphjs/commit/0c18faba2b55fe82c16806d221fc54d2cd42c992))

# [1.0.0-alpha.3](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.2...v1.0.0-alpha.3) (2021-09-22)

### Features

- move to fully instance based design, no more globals ([c036220](https://github.com/sciactive/nymphjs/commit/c0362209b90a475b8b85269a829b0ec6bed4465f))

# [1.0.0-alpha.2](https://github.com/sciactive/nymphjs/compare/v1.0.0-alpha.1...v1.0.0-alpha.2) (2021-09-21)

### Features

- allow multiple instances of Nymph, including transactional instances ([8ff8bcf](https://github.com/sciactive/nymphjs/commit/8ff8bcf4d549998faa2b3d86440394d75bcdc202))
- implement qref selector clause ([7763324](https://github.com/sciactive/nymphjs/commit/776332482ec91f15b62a4b59d3f6ca97d1f16b99))

# 1.0.0-alpha.1 (2021-09-06)

### Bug Fixes

- ability granting and level calculation with regard to disabled groups ([8c3c17b](https://github.com/sciactive/nymphjs/commit/8c3c17bf4e7f10e59260f2ca700b36fb36bead25))
- export all defaults also as named exports ([7555190](https://github.com/sciactive/nymphjs/commit/7555190e24ea4d8cf5f2a79cab6944661cf8f609))
- gatekeeper should always return a boolean ([d3f9c7f](https://github.com/sciactive/nymphjs/commit/d3f9c7f3cbef76bb5de9696ec19970773499838c))
- new user email used wrong name ([e092f3f](https://github.com/sciactive/nymphjs/commit/e092f3f770457d39b22f234f9e227b05f8a61237))
- tilmeld register and login ([99b12d2](https://github.com/sciactive/nymphjs/commit/99b12d2799d8ccf2d8fb7bdb3e3b86051e7e7f88))
- typescript errors because caught errors were unknown type ([73425ab](https://github.com/sciactive/nymphjs/commit/73425abb321263d96605f40397162b3e8a0ed1a8))

### Features

- added user and group validation functions ([cc4704e](https://github.com/sciactive/nymphjs/commit/cc4704e06162d580dfd7672602060814b294fa66))
- began migrating Tilmeld ([f44013b](https://github.com/sciactive/nymphjs/commit/f44013b7436272baa49d3920c814aa32676e2156))
- finish migrating Tilmeld User class ([f40afa6](https://github.com/sciactive/nymphjs/commit/f40afa63fe03988251dcd76752d41254c233a966))
- finished migrating Tilmeld user/group system ([8074b74](https://github.com/sciactive/nymphjs/commit/8074b74b58dba9d87f1f87cef09d3ca0befaafac))
- finished personal account registration and management ([b7d0935](https://github.com/sciactive/nymphjs/commit/b7d09358ce6055abe721aace9b8d797d6b95ac50))
- finished Tilmeld setup/admin app. fixed some user/group issues ([1c51dd5](https://github.com/sciactive/nymphjs/commit/1c51dd52768b14f6f6674f6d06001c883b46ef51))
- implement query parser on primary and secondary group search ([3fea057](https://github.com/sciactive/nymphjs/commit/3fea057f646296541d47adf18b96920afc795ca9))
- implement Tilmeld auth with cookies/headers ([6caf280](https://github.com/sciactive/nymphjs/commit/6caf2804ca72df2a80a62d61077129e3a53d6dae))
- migrated Tilmeld client ([fc7e380](https://github.com/sciactive/nymphjs/commit/fc7e3809949630f92177ca295c06771985815cb4))
