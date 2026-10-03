# Runner設定GroupのPR引渡し（2026-10-04）

導入手順、Native設定・削除、Repository許可、受領意思の永続化と初回自動利用可能化を、受入済みのAWOP-05-10-R11〜R39から各所有RepositoryのGroup Branchへ集約した。Protocol変更はない。

| Repository | Base | Head | PR |
| --- | --- | --- | --- |
| 仕様・Tooling | main | coordination/runner-setup-copy-20261002 | [#242](https://github.com/awop-work/ai-worker-operations-platform/pull/242) |
| Control Plane | develop | coordination/runner-setup-copy-20261002 | [#131](https://github.com/awop-work/awop-control-plane/pull/131) |
| Web | develop | coordination/runner-setup-copy-20261002 | [#36](https://github.com/awop-work/awop-web/pull/36) |
| Runner | main | coordination/runner-setup-copy-20261002 | [#48](https://github.com/awop-work/awop-runner/pull/48) |

Web／Control Planeは既存変更がdevelopへ統合されており、mainとの比較では無関係な多数の変更が混ざる。そのため正式TicketのIntegration targetをdevelopへ訂正し、今回のRunner差分だけでPRを作成した。MainへのMergeはしていない。

Runnerはcc0f190、Webは973cdd5、Control Planeは5f262be。通常Checkoutの未受入AI連携・他画面変更は含めず、生成配布物、署名素材、環境値、Raw Log、RuntimeはGitへ追加していない。Webの既存Runner読込表示が参照するSkeleton helperは必要依存として含め、別のCurrentUser本体の表示変更と生成next-envは除外した。

検証は、仕様check:agentsの15件とlocal:testの17件、WebのLint・型検査・Test・Next Build、Runner Unit 570件成功を確認した。Runnerの署名済み使い捨てApp検証1件は実行条件によるskip。Native Buildと署名・公証・配布検証はR38の独立Evidenceで確認済み。Webの対象interaction46件、NativeブラウザーのEnter／Space・focus・Escape、実HTTPS API adapterとの結合も成功済み。

Control Planeの最終checkは準備・Architecture・file size・Lint・型検査・一般回帰1590件を通過し、Migration projectionの非引用識別子だけで1件失敗した。R39で対象Testの二つのregexを修正し、必須比較2件・型検査・Lintを確認した。後続Next Buildも成功。一般回帰のDB関連skip199件は成功とは扱わず、R35必須実DB9件とR26／R30の対応DB Gateは別Evidenceで確認済み。PR CIのCritical database gatesにも対象を含めた。PR最終HeadのCI結果はGitHub側を正本にする。

Runner 0.1.17の署名済みDMGと復旧ZIP、未署名原本、実結合・Native操作・構造レビュー・PR用の私的検証記録はGit対象外の永続acceptance-artifactsに保持する。ローカル配布とchecksum照合は完了しているが、利用者の開発DB Migration・Server再起動・インストール済みApp更新はこのPR作成で行っていない。

PR CIでRunner／Webは成功。Control PlaneのError class拒否はR40で既存constructorへ置換し、class Gate・対象5件・型検査・Lint成功を確認して受入。Agent Toolingの古いBuild参照はR41で一行修正し、bootstrap検証の実行と成功を確認した。CIの最終結果は各PRの最新Headを参照する。
