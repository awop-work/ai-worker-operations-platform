# 現行入力の取消・待機・Browser DB検証

- Worker: coordinator
- Outcome: local database checks completed with stated exclusions; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T16:25:53Z

## 対応

- 現行Critical DB一覧22ファイルのうち、Git履歴を作る合成Demo fixtureを除く21ファイルを実行し、107件が成功した。fail・skip・cancel・todoは0で、共通TAPガードも成功した。
- この21ファイルには、取消C0の5ケースとC2の2ケース、WAITINGの3ケース、R4安全経路が含まれる。取消は権限、競合、Audit失敗時のrollback等を、WAITINGは他Projectへの影響とAssigneeのClaim境界を、R4は失効・更新されたLeaseや安全停止証明の境界を検証する。
- Browser operations DB Gateの5ファイルを別の専用PostgreSQL 16で実行し、16件成功、fail・skip・cancel・todoは0。共通TAPガードも成功した。C20のActor Context fixtureはこの5ファイルに含まれる。
- 両実行のControl Plane入力は `bc90cdb9ad462af6ada071d50121e0f189eb77db9c01e4323e0fe6d38a2a261f`、Protocol入力は `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。隔離コピーと現行Repositoryの入力一致を実行前後に確認した。
- 各対象Integration TestのSHA-256は、WAITING `b8d2b6839456ebb2986689562aa91ccdef4c4284226e7886842eea4bf05a47ec`、R4 `2be08e9b63ae8bd37fbf2c4763b33de5cd8755cf4e9f26c1e9885a94a332a1d7`、取消C0 `59d90b875e2438fcb9c85d3b9109278210c1c1ba1a0987eb49686a507ca19d09`、取消C2 `a1efeefd092e29514dd102a9e4d3e71558db7f9df015de79f0411fdcda186743`、Actor Context `97cf4b469419f8838c40da80ef97073beee6790021b1bcb4ef87c0a2aaabea33`。

## 留保

- Critical DBの合成Demo fixtureは未実行であり、Critical全体の成功とは扱わない。Browser operations DBテストはブラウザ画面操作の検証ではない。
