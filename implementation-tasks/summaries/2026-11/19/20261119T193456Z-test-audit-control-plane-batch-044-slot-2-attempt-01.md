# test-audit-control-plane-batch-044 実行Summary

- Task: test-audit-control-plane-batch-044
- Worker: slot-2
- Attempt: f563768e-1c39-417d-8d41-b97b0321f73d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:34:56.972Z

## 実行結果

静的調査で対象8ファイルの16宣言・16 runtime testを確認。暫定主分類はA=13、D=2、U=1、B=C=E=F=0。実行状態とテストの価値は重なり得るため、CIで実行されないDの2件にも価値を別記した。全候補との重複・独自性の照合、および現在HEADの独立確認は未完了のためpartial。テスト実行・ファイル変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的調査: 対象テスト、package.json、tsconfig、CI workflow/actions、compiled test runner、関連要件を閲覧: 16 test宣言を確認。テスト実行なし。CI実行状況は設定から推論し、実行ログは未確認。

## Findings

- 報告（未検証）: 基準として指定されたcommitは926772ffe2e8b13644de942190671860012db6c7。開始時の提供git statusは926772fを示すが、現在HEADや後続変更は独立に確認していない。
- 報告（未検証）: CI: package.json:43-45,51-55、scripts/quality/run-compiled-tests.ts:44-55,71-122、scripts/quality/database-gate-test-paths.ts:4-9,109-123により、regularは登録済みDB gateを除外してcompiled *.test.jsを探索する。.github/workflows/ci.yml:33-39はRUN_DATABASE_INTEGRATION=0、同:41-95はPR時にinviteをcritical gateで実行、同:112-151は手動dispatchでCLI intakeを実行。.github/actions/run-product-database-gates/action.yml:126-147は手動dispatchのC23/C24 gate、.github/actions/run-database-gate/action.yml:31-35はDB opt-in=1。条件付きskipは価値の低さを意味しない。
- 報告（未検証）: tests/integration/awop-12-06/git-reconciliation.test.ts:197 — A: 実Gitの拒否とremote先端維持に加え、REMOTE_UPDATED結果のWAITING・再push禁止・cancel reviewを検査。ただしGit拒否から結果への接続は手作りresultでありproduction transport全体ではない。
- 報告（未検証）: tests/integration/awop-12-06/git-reconciliation.test.ts:238 — A: 実Git treeの内容変更・mode変更、およびcontract・impact変更の4条件でsnapshot staleと外部書込み拒否、remote heads不変を検査。1 test内の4状況であり4登録ではない。
- 報告（未検証）: tests/integration/awop-12-06/git-reconciliation.test.ts:289 — A: 実bare remoteへのpush後、UNKNOWN結果がWAITING・reconciliation必須・外部再試行禁止となりremote commitが1つであることを検査。実際の再照会ワークフローや再pushが発生しないことの完全な観測ではない。
- 報告（未検証）: tests/integration/awop-12-06/git-reconciliation.test.ts:318 — U: 実Gitのsquash/cherry-pick/revertのtree・remote refsと、別途構成したsquash確認のCONFIRMEDおよび証拠なしWAITINGを検査。Gitの実結果をconfirmation evidenceに実際に変換する経路はなく、製品固有の検出価値・代替との同一性は未確定。3種類は1 test内の操作。
- 報告（未検証）: tests/integration/awop-invite-production-composition.test.ts:84 — A: absent、token mismatch、REVOKED、期限ちょうどの4条件×issue/reissueの8反復で拒否・transaction/mailなしを確認。readsのclock順序は実装詳細だが副作用なしは重要。8独立testではなく1登録で、途中失敗は後続反復を止める。
- 報告（未検証）: tests/integration/awop-invite-production-composition.test.ts:127 — A: production routeとDBで招待発行・コード発行・受諾、membership・invite状態・replay拒否・auditへの秘密値非混入を確認。成功状態の同時存在は確認するが、途中失敗注入による原子性の直接証明ではない。
- 報告（未検証）: tests/integration/awop-invite-production-composition.test.ts:172 — A: コード配送失敗の公開error sanitization、reissue後の旧generation REVOKED・新PENDING、auditを確認し回復を検出。
- 報告（未検証）: tests/integration/awop-invite-production-composition.test.ts:233 — A: 非adminはmail送信なし、adminの配送失敗は公開responseから詳細を隠しFAILED auditを記録。
- 報告（未検証）: tests/integration/awop-invite-production-composition.test.ts:260 — A: 既存memberの受諾は409と固有error、invite/codeはPENDINGかつaudit増加なし。要件根拠: requirements/02-project-access.md:56-64。
- 報告（未検証）: tests/integration/baseline-analysis-api/production-composition.integration.test.ts:55 — A: runtime未構成時のstart/read routeが共に503でfail closed。
- 報告（未検証）: tests/integration/baseline-analysis-api/production-composition.integration.test.ts:74 — A: Node runtime ownerの登録でbaseline start/draft read/lifecycle依存がproduction bridgeに公開されることを確認。Prismaはstubで、identity比較も含むため実DBや業務フローの証明ではない。
- 報告（未検証）: tests/integration/baseline-analysis-api/production-flow.integration.test.ts:258 — D（価値はA相当）: production compositionから実DB、Runner claim/result、taskless Draftの取得・submit・再開、CSRF・cross-project・offline・session rotationを検査するが、regularはRUN_DATABASE_INTEGRATION=0でskip、.githubの明示DB gateに当該file登録が見当たらない。tsconfig.control-plane-tests.json:100でcompile対象。CI設定の静的観察であり実行ログではない。
- 報告（未検証）: tests/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts:178 — A: 実PostgreSQLでunsubmitted/stale拒否、confirmとevidence/map、duplicate拒否、注入失敗のrollback、複数repository維持とrefreshを1 testで検査。loop :819は2 mapのassertionでtest登録ではない。手動product gateで実行される設計。要件はrequirements/08-maps.md:130-142およびrequirements/03-request-contract.md:86-90。
- 報告（未検証）: tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:118 — A: 実DBで重複issueと他instanceの再開、claim競合、project/repository不一致拒否、draft後の再開およびretry/invalidation競合を検査。:501のwinner=[retry,invalidation]は1 test中の2反復。手動product gateで実行される設計。
- 報告（未検証）: tests/integration/cli-chat-intake.test.ts:50 — A: 実DBのconcurrent replay、session/membership/runner binding失効、mutation直前失効、immutable approval、dispatch障害後回復、拒否時rollbackを検査。ループは独立登録でなく、role patch=[LEFT,VIEWER]、状態=[CLARIFYING,CONTRACT_DRAFT]、approval patch=[旧request version,旧contract,version 99]、失効=[membership LEFT,role VIEWER,owner変更,binding REVOKED,session CLOSED]、rollback failure=[before,after]など。手動専用gateで実行される設計。
- 報告（未検証）: tests/integration/github-identity.test.ts:68 — D（価値はA相当）: 実Prismaで数値IDによる作成・名前更新・同一user再利用・別ID分離・session接続を検査するが、regularはDB opt-in=0、.githubのDB gateに当該fileは見当たらず、確認した明示test compile対象にもない。tests/unit/github-identity.test.ts:74,106はcreate/reuseをin-memory clientで検査するが、実DBの永続化・session関連付けを同じ境界で検知しないためB/Eとは判定しない。要件: requirements/02-project-access.md:64。
- 報告（未検証）: 宣言と登録: 全8ファイルでnode:testのトップレベルtest宣言16件。確認した反復はいずれもtest callback内部であり、動的登録による追加testはない。16件は条件付きskip前の登録数で、実際の実行・成功数ではない。
- 報告（未検証）: B/Eの同一入力境界・結果・故障を満たす具体的代替は確認できず、Fの互換性・動的参照調査も未完了。Aは確認した重要な検出挙動に基づく暫定判定であり、リポジトリ全体に同等検査が存在しない証明ではない。

## Follow-up

- A各件の独自性を関連unit/integration testと個別照合し、厳密なB/E判定を完了する。
- github-identity.test.tsの全tsconfig経由の間接取り込みと、CI外の実行入口を追加確認する。
- 現在HEADと指定baselineの一致、および後続変更の有無を読み取り専用手段で確認する。
