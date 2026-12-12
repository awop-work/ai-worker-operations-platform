# Runner設定GroupのPR引渡し（2026-10-04）

導入手順、Native設定・削除、Repository許可、受領意思の永続化と初回自動利用可能化に加え、通常Checkoutに残っていたAI設定・CUI操作・Repository解除・その他の画面変更を各所有RepositoryのGroup Branchへ集約した。正式Ticket R45〜R53で入力保全、統合、契約レビューを管理する。Protocol変更はない。

| Repository | Base | Head | PR |
| --- | --- | --- | --- |
| 仕様・Tooling | main | coordination/runner-setup-copy-20261002 | [#242](https://github.com/awop-work/ai-worker-operations-platform/pull/242) |
| Control Plane | develop | coordination/runner-setup-copy-20261002 | [#131](https://github.com/awop-work/awop-control-plane/pull/131) |
| Web | develop | coordination/runner-setup-copy-20261002 | [#36](https://github.com/awop-work/awop-web/pull/36) |
| Runner | main | coordination/runner-setup-copy-20261002 | [#48](https://github.com/awop-work/awop-runner/pull/48) |

Web／Control Planeは既存変更がdevelopへ統合されており、mainとの比較では無関係な多数の変更が混ざる。そのため正式TicketのIntegration targetをdevelopへ訂正し、今回のRunner差分だけでPRを作成した。MainへのMergeはしていない。

R45〜R53の差分分類は[最終監査](../../research/audits/pr-local-delta-audit-20261004.md)を参照。保存入力184 Pathと保存後の追補を照合し、生成next-envのみ除外する。生成配布物、署名素材、環境実値、Raw Log、Runtime、私的入力SnapshotはGitへ追加しない。通常Checkoutの未Commit変更は保全する。

検証は、仕様check:agentsの15件とlocal:testの17件、WebのLint・型検査・Test・Next Build、Runner Unit 570件成功を確認した。Runnerの署名済み使い捨てApp検証1件は実行条件によるskip。Native Buildと署名・公証・配布検証はR38の独立Evidenceで確認済み。Webの対象interaction46件、NativeブラウザーのEnter／Space・focus・Escape、実HTTPS API adapterとの結合も成功済み。

Control Planeの最終checkは準備・Architecture・file size・Lint・型検査・一般回帰1590件を通過し、Migration projectionの非引用識別子だけで1件失敗した。R39で対象Testの二つのregexを修正し、必須比較2件・型検査・Lintを確認した。後続Next Buildも成功。一般回帰のDB関連skip199件は成功とは扱わず、R35必須実DB9件とR26／R30の対応DB Gateは別Evidenceで確認済み。PR CIのCritical database gatesにも対象を含めた。PR最終HeadのCI結果はGitHub側を正本にする。

Runner 0.1.17の署名済みDMGと復旧ZIP、未署名原本、実結合・Native操作・構造レビュー・PR用の私的検証記録はGit対象外の永続acceptance-artifactsに保持する。ローカル配布とchecksum照合は完了しているが、利用者の開発DB Migration・Server再起動・インストール済みApp更新はこのPR作成で行っていない。

PR CIでRunner／Webは成功。Control PlaneのError class拒否はR40で既存constructorへ置換し、class Gate・対象5件・型検査・Lint成功を確認して受入。Agent Toolingの古いBuild参照はR41で一行修正し、bootstrap検証の実行と成功を確認した。CIの最終結果は各PRの最新Headを参照する。

## 全ローカル差分の追加反映

Control PlaneにはRepository URLから基準Branchを確認する登録、Repository解除、Runner CLI会話送信、Task読取Context、コメント表示名を統合。RunnerにはAI Provider設定、CLI検出、CUI登録・起動停止・Task読取・会話を統合。WebにはRepository解除の確認・再試行、Request承認・Task完了・コメント・Dashboard等の既存変更を含める。

古いHeartbeatを持つ一時停止中Runnerもオフラインと判定し、受領意思と永続状態は変更しない。画面の「接続・実行準備を確認中」は実行準備未完了の表示であり、継続処理の証拠ではない。表示更新はメニューを開いた時または「接続状態を更新」による取得で、自動Pollingは実装していない。

最終統合Snapshotの専用DBは42件、会話DBは3件、実Runner／Route／DBの解除・失敗後再試行は4件が成功し、失敗・skipはない。IPCは5件、Web対象UIは422件、Runner C1は11件と関連51件、Native PATH／証明書Fixtureは2件が成功。型検査・対象Lint・Native Build・Web Build・diff checkも確認済み。全体回帰は最新PR HeadのCIで確認する。

Source Version更新は署名済み配布とは別である。新たな署名・公証・配布、実ユーザーApp更新、実AI送信は未実施。

## アンインストール時の自動登録解除

R42〜R44を受入。アンインストール確認後に常駐を停止し、Device認証で自己登録と全Project／Repository連携を解除してからLocalを削除する。通信失敗ではApp・Credential・retry Bindingを残し、Webへ移動せず同じ画面から再試行できる。応答紛失・Server解除後のLocal部分失敗も解除済み確認とLocal receiptで再試行する。旧Credentialを通常認証へ復活させず、他Runner・Repository・履歴を保持する。

検証はControl Plane Unit15件、専用実DBの新6件と既存Web削除5件の計11件、Runner対象48件とNative Build、実Runner／Route／DBの結合4件が成功。Runnerの署名済みTrash fixture一件は実行条件によるskipであり、新版の署名・公証・配布と利用者App更新は未実施。これまで保持する0.1.17配布Artifactには本変更が含まれない。結合harnessはTypeScriptの型検査対象へ含め、Guardを備えたFixture限定で実行し、証跡はGit対象外へ保存する。最終Headの全体回帰は各PR CIで確認する。

最終反映Commit: Runner `13052ed`（Source 0.1.23）、Control Plane `ca0cd8ec`、Web `eaff642`。R50で既存navigation Testを読込中／読込完了後へ整合し、通常checkの52件とBuildが成功。R45〜R53は受入済み。最新HeadのCI結果は各PRを正本とする。

R51で階層下の既存Snapshot Testを使い捨てGit Fixtureへ分離。指定7件はGit Checkout外からも成功し、helper安全条件は保持。Web `eaff642`とControl Plane `ca0cd8ec`（通常check・Critical database gates）は最新CI成功。仕様 `b88bb361`のCIも成功。Runner `13052ed`と本追補文書の最新CIは再実行中で、成功とは扱わない。

最終追補: Runner `557db1b`、Control Plane `e8dc2e2f`。R52で外部ビルド依存の一件を専用acceptanceへ移動し、入力不足をfailとする。R53はClaim RouteをTest Buildへ含める一行だけの変更。最終compiled Control Planeを指定したloader acceptanceはpass1／fail0／skip0。通常Integrationのzero-skip CIを保持。両PRの最新CIは再実行中。
