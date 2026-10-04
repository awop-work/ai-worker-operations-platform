# AWOP-05-10-R55: Task読取のErrorを既存tagged方式へ統一

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P2
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md、requirements/09-interface-and-artifacts.md 13、15.4
- 依存：AWOP-05-10-R46（DONE）、AWOP-05-10-R49（DONE）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main

## 目的

Runner PR #48の最新レビューP2に対応し、Task読取既定値のraw Error classをRunner既存のcreateTaggedError／isTaggedError方式へ合わせる。機能要件の拡張ではなく局所品質修正として扱い、既存CUI読取の入力補完・安全な案内・失敗時の秘匿を維持する。

## Write Scope

- `src/runtime/runner-task-read-defaults.ts`
- `src/runtime/runner-cli-bridge.ts`
- `tests/unit/runner-cli-bridge.test.ts`

不足するScopeは変更前にCoordinatorへ報告する。

## 対象

- [x] Error生成を既存tagged方式にし、唯一の呼出元のinstanceofを対応するguardへ更新する
- [x] 不正入力、未設定AI、Project binding不足の案内文言と終了コード2を維持する
- [x] 想定外Errorは終了コード1の一般案内に限定し、同じnameを持つだけのErrorやRaw詳細を安全な案内として露出しないことを対象Testで確認する

## 対象外

- 認証／認可、Owner-only socket、単一操作lock、再試行、Session、Protocol、設定永続化、署名／配布、Native挙動の変更
- 他のErrorの一括変換、新規class gate、無関係なRefactor、依存追加
- 通常Checkout、実ユーザーRunner、外部Service、Commit／Push／PR操作

## 受け入れ条件

- [x] 対象raw classとinstanceof依存がなくなり、既存WeakMapによるError identityを使う
- [x] 既存のTask読取補完と入力拒否を保ち、正規案内は終了コード2、予期しないErrorは秘匿された終了コード1となる。失敗時はTask実行を呼ばない
- [x] 型検査、Test compile、変更に対応する対象Unit／IPC検証、diff checkが成功し、変更はScope内に限定される
- [x] 最終PR Headの全体CIをCoordinatorが確認する

## 検証・引渡し

所有package.jsonを正本とし、npm run typecheck、npm run test:compileと対象compiled Testを使う。Runnerにはlint scriptがないため新設しない。既存Runner bridgeテストが補完・終了コード・秘匿を観測する境界であり、同じFileへ最小限の不足ケースを追加する。名だけで偽装したErrorを正規guardが拒否することも確認する。IPCがsandboxで拒否される場合はHost環境事故として未確認を引き渡し、テストをskipやMockへ置き換えない。重い全体Unit／Integration／Native Build／unsigned distributionは最終Head CIへ委譲する。署名、公証、実AI送信、DBはこの変更のGateではない。

## Coordinator準備

最新仕様PR #242 Head c58c1b9826460e6ce223b94e100fee3732682c8aの要件・R46／R49を取得して確認。Runner PR #48 Head 557db1b51e6ab8f74e0c178a972464fa72b4502a、Base e899d8066e2c7e218fd356a3ef9964b3fb4a5682。既存CIは成功、レビュー指摘のclassと唯一のinstanceof呼出元は現在Headに存在する。既存tagged-error.tsのWeakMap方式に統一でき、仕様Decisionや外部前提の不足はない。三WorkerはIDLE、同名Group BranchのRunner WorktreeはHead一致かつclean、Write Scopeの競合なし。GitHub Runner #48の読み取り・fetch・修正push、仕様PR #242の読み取り・fetchは利用者承認済み。仕様Remote変更とレビュー返信・Mergeは未承認。

## attempt-01回収・環境復旧・PR更新

partial Reportを確認・回収。3ファイルだけの差分を確認し、class／newをtagged factoryへ、唯一のinstanceofを専用guardへ置換した。safe案内文言・終了コード・既定値補完は不変。旧constructor依存を除去し、同じCLI境界の181行の対象Testへ必要なケースだけを追加して分割不要と判断した。

WorkerはNode 22と依存未配置の環境で型検査・compileに失敗。CoordinatorはNode 24.18.0と既存ローカル依存を使用。通常Runnerのインストール済みProtocolは古いCommitだったため、その試行結果は受入Evidenceへ使わず、ローカルGitに存在する指定Commit 862ba4e43fc13982b5973ab59c9d8d52c88f25bfのSourceを隔離してbuildし、Worktree専用依存として配置した。外部Protocol接続・通常Checkoutの変更・依存やlockfile変更はない。

正しい固定依存とNodeでnpm run typecheck、npm run test:compileが成功。対象compiled runner-cli-bridge.testの実IPCを含む10件は10 pass／0 fail／0 skip。型付き案内、不正入力、AI／Project不足、予期しないErrorと名前偽装の秘匿、失敗時のTask実行抑止を確認。git diff --checkも成功。現在Remote Headが開始時と一致することを確認して、Commit d47793bを元PR #48へ通常pushした。全体CIはこの最終Headで確認する。

## 最終Head CIとWorker引渡し

CoordinatorはHead d47793b4b7fc03ba8a9a2965f4c12ea3884c6132の[CI run 37164481166](https://github.com/awop-work/awop-runner/actions/runs/37164481166) SUCCESSと現在PR Headの一致を確認。Typecheck、Unit、C2 Git通知照合、Integration、Runner Build、unsigned distribution validationが成功。Unitは611 pass／0 fail／1 skip、C2は1 pass／0 fail／0 skip、Integrationは171 pass／0 fail／0 skip。局所対象10件は0 skipであり、全体Unitの既存条件付きskipとは区別する。署名・公証・実AI操作は本TicketのGateではない。

全体Unitのskipは「signed disposable copies pass real distributor validation and macOS Trash, while tampered copies remain」。既存の正式署名済み使い捨てApp入力を要するケースであり、本変更のCLI境界やIntegration Gateではない。

attempt-01の唯一の未確認であった環境と検証はCoordinator確認で解消した。Workerは現Headと対象Source・本Evidenceを読み取りで確認し、担当範囲のcompleted Reportを返す。新しい編集、成功済み検証の反復、DB／外部Service、Commit／Push、仕様Ticket編集は不要。Coordinatorによる型検査／compile／実IPC／CI確認とWorker自身の実行を区別して報告する。

## Coordinator受入

attempt-02 completed Reportを確認・回収。現在SourceとHeadは最終CI対象のd47793b4b7fc03ba8a9a2965f4c12ea3884c6132のままでWorktreeはclean。3ファイルの差分、既存tagged identity、案内・終了コード・秘匿・実行抑止、四ACと検証Evidenceを照合して受入した。[Runner PR #48](https://github.com/awop-work/awop-runner/pull/48)へ反映済み。最新レビューのP2は局所品質修正として解消し、他の要件上の実装変更は不要。仕様Remoteへのpush、レビュー返信、Mergeは行っていない。
