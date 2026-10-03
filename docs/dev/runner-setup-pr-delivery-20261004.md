# Runner設定GroupのPR引渡し（2026-10-04）

導入手順、Native設定・削除、Repository許可、受領意思の永続化と初回自動利用可能化を、受入済みのAWOP-05-10-R11〜R44から各所有RepositoryのGroup Branchへ集約した。Protocol変更はない。

| Repository | Base | Head | PR |
| --- | --- | --- | --- |
| 仕様・Tooling | main | coordination/runner-setup-copy-20261002 | [#242](https://github.com/awop-work/ai-worker-operations-platform/pull/242) |
| Control Plane | develop | coordination/runner-setup-copy-20261002 | [#131](https://github.com/awop-work/awop-control-plane/pull/131) |
| Web | develop | coordination/runner-setup-copy-20261002 | [#36](https://github.com/awop-work/awop-web/pull/36) |
| Runner | main | coordination/runner-setup-copy-20261002 | [#48](https://github.com/awop-work/awop-runner/pull/48) |

Web／Control Planeは既存変更がdevelopへ統合されており、mainとの比較では無関係な多数の変更が混ざる。そのため正式TicketのIntegration targetをdevelopへ訂正し、今回のRunner差分だけでPRを作成した。MainへのMergeはしていない。

Runnerはa2ecf8a、Webは973cdd5、Control Planeはd8ffd4b。通常Checkoutの未受入AI連携・他画面変更は含めず、生成配布物、署名素材、環境値、Raw Log、RuntimeはGitへ追加していない。Webの既存Runner読込表示が参照するSkeleton helperは必要依存として含め、別のCurrentUser本体の表示変更と生成next-envは除外した。

検証は、仕様check:agentsの15件とlocal:testの17件、WebのLint・型検査・Test・Next Build、Runner Unit 570件成功を確認した。Runnerの署名済み使い捨てApp検証1件は実行条件によるskip。Native Buildと署名・公証・配布検証はR38の独立Evidenceで確認済み。Webの対象interaction46件、NativeブラウザーのEnter／Space・focus・Escape、実HTTPS API adapterとの結合も成功済み。

Control Planeの最終checkは準備・Architecture・file size・Lint・型検査・一般回帰1590件を通過し、Migration projectionの非引用識別子だけで1件失敗した。R39で対象Testの二つのregexを修正し、必須比較2件・型検査・Lintを確認した。後続Next Buildも成功。一般回帰のDB関連skip199件は成功とは扱わず、R35必須実DB9件とR26／R30の対応DB Gateは別Evidenceで確認済み。PR CIのCritical database gatesにも対象を含めた。PR最終HeadのCI結果はGitHub側を正本にする。

Runner 0.1.17の署名済みDMGと復旧ZIP、未署名原本、実結合・Native操作・構造レビュー・PR用の私的検証記録はGit対象外の永続acceptance-artifactsに保持する。ローカル配布とchecksum照合は完了しているが、利用者の開発DB Migration・Server再起動・インストール済みApp更新はこのPR作成で行っていない。

PR CIでRunner／Webは成功。Control PlaneのError class拒否はR40で既存constructorへ置換し、class Gate・対象5件・型検査・Lint成功を確認して受入。Agent Toolingの古いBuild参照はR41で一行修正し、bootstrap検証の実行と成功を確認した。CIの最終結果は各PRの最新Headを参照する。

## アンインストール時の自動登録解除

R42〜R44を受入。アンインストール確認後に常駐を停止し、Device認証で自己登録と全Project／Repository連携を解除してからLocalを削除する。通信失敗ではApp・Credential・retry Bindingを残し、Webへ移動せず同じ画面から再試行できる。応答紛失・Server解除後のLocal部分失敗も解除済み確認とLocal receiptで再試行する。旧Credentialを通常認証へ復活させず、他Runner・Repository・履歴を保持する。

検証はControl Plane Unit15件、専用実DBの新6件と既存Web削除5件の計11件、Runner対象48件とNative Build、実Runner／Route／DBの結合4件が成功。Runnerの署名済みTrash fixture一件は実行条件によるskipであり、新版の署名・公証・配布と利用者App更新は未実施。これまで保持する0.1.17配布Artifactには本変更が含まれない。結合harnessはTypeScriptの型検査対象へ含め、Guardを備えたFixture限定で実行し、証跡はGit対象外へ保存する。最終Headの全体回帰は各PR CIで確認する。
