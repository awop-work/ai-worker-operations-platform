# AWOP-10-35-C20: Browser actor context fixtureの前提と後片付け

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 対応要件：AWOP-10-35 phase1-C／5、requirements/09-interface-and-artifacts.md §14.2、requirements/10-deployment-and-quality.md §18.2、現行Task／Membership／ProjectRoleの外部キー
- 対応AC：該当なし（利用者の横断Refactor依頼）
- 依存：既存依存・現在のSchema／migration・Root所有PG16。C13／C17の正式受入は前提にしない。

## 目的

最終Browser operationsグループで再現した既存actor context fixtureの不整合を直し、元の4ケースと期待値を現行の安全条件で実行できるようにする。承認画面は現在の承認者またはTask Assigneeだけに詳細を表示し、未割当OPEN Gateは権限のあるProject Adminも閲覧できる。この製品filterは維持する。

## Write Scope

- `control-plane:tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts`

## 受け入れ条件

- [x] 同じfixture内だけで、自動生成Automation SettingsのProject限定cleanupとTaskの`assigneeUserId: values.userId`を維持する。setupの同じTransactionでProject作成後・Task作成前に、fixture ProjectのPROJECT_ADMIN Roleと、`values.userId`の同Role・ACTIVE Membershipを既存`now`で作る。cleanupはTask削除後・Project削除前に、fixture ProjectのMembership→ProjectRoleを削除する。それ以外のSource byte、元の4ケース・期待値・認可port・残る削除順を維持する。
- [x] 既存strict設定による対象emit／alias rewrite、変更ファイルLint、diff checkの成功を確認する。同一Sourceに対するRootの成功済みstrict記録は一致を検証して再利用できる。Workerは未実行コマンドを自分の実行と書かず帰属を明示する。新しいテスト、assertion緩和、型抑制は加えない。
- [x] Rootが上記fixture差分だけであること、最終登録Sourceと実行Sourceの一致、他者差分の保持を確認する。現行migration・専有Prisma／PG16・既存共有TAP guardでBrowser operations全16件がpass、fail／skip／cancel／todoは0。Sourceが変わらないCritical104件とCancel10件は再利用する。

## 対象外

製品の認可filter、Schema、CI／compiler／collector、依存、元のresponse期待値、actor偽装拒否、別Project／未認証拒否、Audit削除、既存DB、外部サービス、Commit・Push・公開の変更。

## 観察と補正の履歴

| 実行Source | 実結果 | 確認した原因と必要な補正 |
| --- | --- | --- |
| 元のfixture | 16件中13 pass／3 fail／0 skip | Project削除時に自動生成Automation SettingsのFK違反。Project限定子削除を追加 |
| cleanup補正後 | 15 pass／1 fail／0 skip | 他の承認者のGateを期待するが、当該TaskのAssigneeが未設定。§14.2に従う正規のTask Assigneeをfixtureへ設定 |
| Assignee設定後 | 13 pass／3 fail／0 skip | Taskの同一Project Membership外部キー違反。migration23と現行modelに従うRole・Membershipとcleanupが必要 |
| 完全なfixture前提を揃えた所有コピー | 16 pass／0 fail・skip・cancel・todo | Role→Membership→Task、Task→Membership→Role→Automation Settings→Projectの順序で成功。製品filterと元の期待値は維持 |

旧revision3の2行限定ScopeではSchemaの前提を満たせなかった。旧Report・評価・失敗は履歴へ保持し、現在のrevision4は上記のfixture lifecycleを一つのScopeとしてplan／dispatchを再評価した。閾値・権限・安全条件を緩和せず、古いReportを新契約の完了報告へ読み替えていない。

## 最終実装と検証

WorkerはRootでDB検証済みの同じ補正を適用した。最終test SHAは`97cf4b469419f8838c40da80ef97073beee6790021b1bcb4ef87c0a2aaabea33`、最終登録Source fingerprintは`3811b827fccd90fd9c4b0722c077cd5ee7963a4f59cc1b8c27de4c4cdde066e1`。Rootは実行済み所有コピーとの完全一致を確認した。

Rootの独立した差分・AST照合では、Role／MembershipのProject・User・Role・status・joinedAt、同じTransaction内の順序、追加deleteの`where.projectId`限定、既存4ケースの全Source byte保持を確認した。許可したfixture追加を除くと元のSource SHA `f8b017de518f9e96cefa49d41433984a9676b909cf75a94a2029bfac2f6f8051`に一致した。

strict emit／alias rewrite、変更ファイルESLint／diff checkと実DB16件は成功。登録Sourceへの適用後は、同一Sourceで成功した16件を再実行していない。全体入力・共有ClientのJS＋宣言hash・他者差分の保持は[横断成果表](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261023T101833Z-coordinator-refactoring-matrix.md)に記録した。

## 2026-10-23の受入記録

Rootは上記の直接照合と実行記録から、ローカル実装・必要検証を充足したと判断した。Jevの最新結果は、fixture変更範囲がNOT_SATISFIED／0.31、型検査・Lint・diffがSATISFIED／0.73、実DBとSource照合がSATISFIED／0.53。元の結果を保存し、正式受入は保留する。低確信度の追加診断も原因を確定する証拠にはならず、Scope／AST／実行結果を別に確認した。

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
