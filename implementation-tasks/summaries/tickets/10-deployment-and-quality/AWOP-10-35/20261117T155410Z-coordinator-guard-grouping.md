# RequestとMapの依存先検査の整理

- Worker: coordinator
- Outcome: local change and focused checks completed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T15:54:10Z

## 変更

- Request APIの4つの任意ポートについて、型・null・必要メソッドを調べる共通判定へまとめた。各ポートのエラーメッセージと検査順、プロパティの読み取り回数は維持した。
- Map Change Approvalの6つのPrisma delegateの前提を一つの一覧で順に検査するよう整理した。失敗時のエラーと短絡順は維持した。
- 適用した差分のSHA-256は `4eb52be2e56a620deec7394e5b686c2889adea14f7a0fddc17231a770d74ee37`。

## 検証

- 変更前後の実装を比較し、Requestの未定義・null・不正値・有効値・例外を投げるgetterなど52ケースと、Mapのdelegate値・getter例外36ケースで結果、エラー名・メッセージ、読み取り順が一致した。
- 両変更を含む隔離コピーのrepository側型検査と、変更2ファイルの個別Lintが成功した。Requestの関連3ファイルはRequest側の整理後、Map側の整理前に25件成功、DB未設定の1件がskipとなった。
- 変更後の現行入力と一致する隔離コピーで、専用PostgreSQL 16に対する既存のRequest実DBテスト5件とMap承認実DBテスト2件が成功し、fail／skip／cancel／todoは0。共通TAPガードも成功した。Mapのdelegate検査自体は前述の変更前後比較で確認した。
- 現行入力の結合SHA-256はControl Plane `bc90cdb9ad462af6ada071d50121e0f189eb77db9c01e4323e0fe6d38a2a261f`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。適用後の対象2ファイルと隔離コピーが一致し、Control Planeの `git diff --check` が成功した。

## 留保

- Mapの実Git E2E、合成Demo fixture、通常テストのGit操作が必要な3ファイル、Hosted CI、正式受入はこの検証結果に含まない。
