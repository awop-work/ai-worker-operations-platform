# test-audit-control-plane-batch-054 実行Summary

- Task: test-audit-control-plane-batch-054
- Worker: slot-2
- Attempt: 0fb275a7-6e66-44a8-8037-7ec891cd55a8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:45:40.372Z

## 実行結果

静的調査: 3ファイルにtest宣言17箇所、登録されるテスト18件。主分類はA=9、B=0、C=0、D=9、E=0、F=0、U=0。Dは通常CIで未実行という状態であり、テスト自体の価値がないことを意味しない。テストやコマンドは実行していない。基準コミット926772ffe2e8b13644de942190671860012db6c7について、提示された開始時情報は先頭短縮IDと一致するが、現在のHEADは独立確認していない。

## 変更Path

- なし

## 検証

- 静的調査のみ（テスト未実行）: 対象3ファイル、CI workflow、package scripts、TypeScript構成、compiled test runner、関連要件を読取。実際のCI結果や現在HEADは未検証。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:33-39 → package.json:52 の check → package.json:45 の test:run:regular → scripts/quality/run-compiled-tests.ts:44-60,81-86,98-125。tsconfig.control-plane-tests.json:75-76 はinviteファイルを明示的に含み、database-gate-test-paths.ts:11-13,126-151 の除外対象は integration のみなので通常CIで登録される。
- 報告（未検証）: load 2ファイルは、通常CIがビルドする tsconfig.repository-maintenance.json:28-37、tsconfig.repository-remaining.json:33-104、tsconfig.control-plane-tests.json:38-160 の明示対象に含まれず、通常CIのrunnerから到達するインポートも確認できなかった。scripts/load/tsconfig.json:3-10 は両ファイルを含むが noEmit、package.json:11-55 と .github/workflows/ci.yml にその実行入口はない。したがって下記9件は通常CIではD。手動実行まで不可能という意味ではない。
- 報告（未検証）: tests/load/staging-database-measurement.test.ts:30「requires the Staging-specific opt-in before reading a target」 D（価値面A候補）: opt-inなしで対象の検査前に拒否されることを検証。
- 報告（未検証）: tests/load/staging-database-measurement.test.ts:37「accepts only the loopback awop_test database for the Staging host」 D（価値面A候補）: 外部ホスト、別DB名、危険なクエリの3 URLを1テスト内で拒否。動的登録ではない。
- 報告（未検証）: tests/load/staging-database-measurement.test.ts:53「uses fixed sequential limits and keeps connection data out of the summary」 D（価値面A候補）: 固定ディスパッチ・quota・時間・並列度・ボディ上限、3 schemaの形式と一部の相違、子プロセス環境へのDB設定と旧接続値の除去を検証。名前と異なりsummaryそのものはこのテストで検証しない。
- 報告（未検証）: tests/load/staging-database-measurement.test.ts:88「rejects cleanup evidence if any owned schema or relation remains」 D（価値面A候補）: 残存なしを許可、schemaまたはrelation残存を拒否。
- 報告（未検証）: tests/load/staging-database-measurement.test.ts:103「returns only allowlisted fields from child measurement output」 D（価値面A候補）: 子processからQUEUE・AUTHENTICATED_QUEUE・SAFETY_PRODUCTS・QUOTAを回収し、識別子・接続データ除去、summary形成、不完全証跡、active row、request size、quota境界失敗を確認。内部ループは8入力（旧503証跡、旧route tuple、新pending証跡欠落・false、admittedResultRowsPersisted/admittedSafetyMarkersPersisted/replayedResultRowsPersisted/replayedSafetyMarkersPersistedの重複）を同一テスト内で検証する。各入力は別登録ではない。
- 報告（未検証）: tests/load/staging-database-measurement.test.ts:419「an abort stops the child without forwarding its output」 D（価値面U）: abort時のrejectメッセージは検証するが、stdout/stderrが実際に転送されないことは捕捉・assertしていない。テスト名の出力抑制保証はこのassertからは立証できない。
- 報告（未検証）: tests/load/synthetic-load.test.ts:124「generates synthetic resource records and B-04 quota boundaries」 D（価値面A候補）: 合成件数、runnerなし・空project、quota対象と対象外、fixtureが生産するattachment/structured/projectの上限と超過をparser・mock transaction越しに検証。
- 報告（未検証）: tests/load/synthetic-load.test.ts:247「measures admission, fairness, safety priority, and local resources」 D（価値面A候補）: 合成profileのadmission集計・理由・retry、project公平順序、safety優先・operation別集計、ローカルDB未計測表示と測定値の形を確認。requirements/10-deployment-and-quality.md:159-165 は合成試験と専用DB統合試験を要求し、実機容量合格とは区別する。
- 報告（未検証）: tests/load/synthetic-load.test.ts:347「requires explicit synthetic capacity input」 D（価値面A候補）: admissionPolicy欠落時にprofileを拒否する。
- 報告（未検証）: tests/project-invites/awop-09-19-c16-invite-read.test.ts:82「Project Admin reads pending invite metadata without token material」 A: 認可済GETの200、公開メタデータ全体、tokenHash・confirmationCode非公開。requirements/02-project-access.md:52-61 は招待と秘密情報保護を規定。
- 報告（未検証）: tests/project-invites/awop-09-19-c16-invite-read.test.ts:107「Member or Viewer authorization is denied before the invite read」 A: authorizeがDENIEDを返す場合の403・エラーとlist未呼出し。実際のMember/Viewer role policyの独立検証ではなく、拒否結果に対するroute動作。
- 報告（未検証）: tests/project-invites/awop-09-19-c16-invite-read.test.ts:124「an authorized empty pending-invite collection is returned as an empty list」 A: 正常な空GETの200と空配列という公開結果。
- 報告（未検証）: tests/project-invites/awop-09-19-c16-invite-read.test.ts:133「invite persistence filters by the trusted Project Context and pending status」 A: mock PrismaへのprojectId・PENDINGフィルタおよび結果を確認しproject隔離の回帰を検出。orderByの完全一致は実装詳細も含む。実DBでの隔離はこのテストでは確認していない。
- 報告（未検証）: tests/project-invites/awop-09-19-c16-invite-read.test.ts:174「malformed ALLOWED results stop before the collection read」 A: 不一致projectId/userId/projectContext、PROJECT_VIEW、permissionVersionの-1、0.5、最大安全整数超過、文字列の計8 patchを1件のテスト内で実行し、403または503かつreadなしを確認。
- 報告（未検証）: tests/project-invites/awop-09-19-c16-invite-read.test.ts:200「invite unavailable checks precede role/operation refusal without eager reads」 A: MEMBERに対しpermissionVersion=-1で503、4で403、いずれもreadなしを確認。ProxyによるroleKey/operationKey参照順のassertはC的な内部詳細だが、主分類はfail-closedの外部結果。
- 報告（未検証）: tests/project-invites/awop-09-19-c16-invite-read.test.ts:227「invite mutation redacts untrusted exceptions」 A: input-invalid/conflictのplain objectとError、throwするgetter、throwするProxyの6入力を1テスト内でPOSTし、503汎用エラーを検証、Proxy property参照なしも検証。
- 報告（未検証）: tests/project-invites/awop-09-19-c16-invite-read.test.ts:262「invite mutation routes map CONFLICT」 A: 409 INVITE_CONFLICTをissue・reissue・revoke・decline各routeで検証。外側ループが登録する2件のうち1件。
- 報告（未検証）: tests/project-invites/awop-09-19-c16-invite-read.test.ts:262「invite mutation routes map INPUT_INVALID」 A: 400 INVITE_REQUEST_INVALIDをissue・reissue・revoke・decline各routeで検証。外側パラメータは(CONFLICT,409,INVITE_CONFLICT)と(INPUT_INVALID,400,INVITE_REQUEST_INVALID)。各件内reissue=false/trueは別登録ではない。
- 報告（未検証）: B/Eは入力境界・観測結果・検出故障が一致する代替を確証できず採用していない。A候補の独自性は全リポジトリに対する完全な重複不存在の証明ではない。Fを示す互換性・動的参照の十分な証拠もない。

## Follow-up

- なし
