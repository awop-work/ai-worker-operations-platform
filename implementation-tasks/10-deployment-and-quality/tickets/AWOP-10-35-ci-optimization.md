# AWOP-10-35: CI高速化と保守性改善

- 状態：DONE
- 優先度：P0
- 見積もり：5人日超。各作業単位を1〜5人日に分け、調査・計測後に合算する
- 対応要件：利用者指定 `awop-refactoring-ci-optimization-plan.md`（2026-10-22）のフェーズ0〜5、`requirements/10-deployment-and-quality.md` §18、各Runtimeの該当要件・確定ADR
- 対応AC：該当なし（利用者による横断Refactor依頼）
- 依存：下表の実装依存・検証依存を使う。個別の評価保留を、無関係な作業への一律の依存にはしない

## 第1フェーズの終了（2026-12-14）

子チケット全21件は受け入れ済み。第1フェーズの追加作業を終了し、最終統合やGitHub Actionsでの所要時間・負荷の比較については、既存の測定記録の範囲にとどめる。

## 目的

公開動作と安全条件を維持し、重複したCI処理と変更時の認知負荷を減らす。CI高速化を先に進め、成果を実測しながら契約・状態・副作用・UIの責務を整理する。

## 2026-11-18の受け入れ

Coordinator は現行差分、実行結果と独立レビューを確認し、保留だったC0、C3、C8〜C17、C20を受け入れた。C0〜C20の子チケットは全21件が `DONE`。[受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)

現行の Critical DB は CI と同じリセット CLI から108件成功。現行 Web は root 140件と nested 701件、Lint、型検査、ビルドが成功。Runner は Unit 1,495件成功、既存の署名済み配布物用1件をスキップし、失敗0件。別途、署名済み Runner と実 macOS VM を使う [C6実環境テスト](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T071415Z-coordinator-c6-live-and-result-replay.md)も成功した。

現行 Control Plane の通常チェックの全工程と、使い捨て Git リポジトリ・専用実 DB を使う Map テストも完了した。通常テストは2,937件成功、失敗0件、既存スキップ333件。Map テストは1件成功、失敗・スキップ0件。

親は `IN_PROGRESS`。最終統合と GitHub Actions 上の所要時間・Runner 負荷の比較を追跡する。

## 元計画との対応

局所修正の受入と、元計画の達成を分けて記録する。「実装済み」は親のDONEを意味しない。

現在のSource・変更不要とした境界・計測・検証は[横断成果表](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261023T101833Z-coordinator-refactoring-matrix.md)へ集約した。過去の局所Reportは当時のSnapshotの履歴として保持する。ローカル実装、検証、独立レビュー、Jevの正式受入と、未承認の外部工程を区別する。

| 元計画 | 現在の実装判断・確認済みの成果 | 残る確認 |
| --- | --- | --- |
| 0 計測 | PR／定期Baseline、工程別wall／user／system、同条件のProtocol packとWeb3組の比較を記録 | Release履歴0件、Branch ProtectionはAPI制限で未取得。Hosted全体・実Runner負荷を未計測と明示 |
| 1-A Control Plane CI | C0受け入れ済み。DB reset と Demo CLI のみを生成する現行経路で、Critical 22ファイル108件が成功 | Hosted CI は親で追跡 |
| 1-B Control Planeビルド | 4 emitのambient／JSX、web noEmitとNext生成型、Jobごとのローカル生成責任を維持。工程別コストを記録 | install／resetの暗黙生成抑止はclean install契約の証拠なしに採用しない。別Programの単純統合は行わない |
| 1-C DB所有権 | C12 committed replay、C14 production fence、C13 Gate競合、C15 WAITING3投影／R4停止証明、C17 Cancel C2を現行ownerへ整理・登録。旧2suiteと重複ケースを置換成功後に削除。無条件Criticalと既存guard維持 | C19のCancel fixtureとC20のBrowser fixture前提・cleanupを補正し、影響する定期59件／専用1件も全件成功。対象の子チケットは受け入れ済み |
| 1-D Runner CI | C1／C16受け入れ済み。重複型検査・cache削除・宣言guardを整理。既存Unitの収集漏れを補い、現行Unit 1,495 pass／1既存skip、Nativeビルド、未署名DMGを確認 | Hosted比較と正式配布は親で追跡 |
| 1-E Protocol CI | C2受入済み。compiler3→1、public prepare維持、配置訂正後190 Test／72生成物／74配布メンバー／12公開入口。局所packの既存比較3.38→0.42秒 | Hosted全体の短縮率と実Git依存再installは未確認 |
| 1-F Web CI | C3受け入れ済み。2つの診断プログラムを維持し、同じcompilerを直接起動。旧新3組の出力一致、現行root 140件・nested 701件、Nextビルドを確認 | 局所のwall timeは旧平均11.09秒、新11.34秒。安定した短縮は未確認 |
| 2 Protocol責務 | AWOP-10-36／C4と配置訂正を受入済み。登録は既存公開モジュールに実装を置き、Finalizer／初期解析／会話／CLI Taskは専用ownerを維持。公開入口・Wire・validatorを保存 | 配置訂正前の3 Consumer型互換と固定依存の生成物一致、訂正後の宣言本文一致・12公開入口・190 Testを確認。外部再installは未実行 |
| 3-A Control Plane判断 | C8で更新2入口の認可結果照合をprivate predicateへ集約。readの評価順・catch-to-falseを維持。Transportは既存parse／認可／Transaction／error ownerを維持 | C8受け入れ済み。fallbackと拒否、異なる副作用順を同じ判断へ統合しない |
| 3-B Cancel | C7受入済み。既存assertionへエラー変換を集約。12 Unit、6実DB、独立レビューと最終Criticalで確認 | CAS／失効／解放／Queue／履歴／Auditとterminal確定の責務を分断しない |
| 3-C Runner常駐／復旧 | C5受入済み。VM capability／単一registry／process観測／停止を同じownerへ集約。Mainは既存startup／reconcile／replay／availability／終了cleanupを維持 | Mainの追加分割は不要と判断。実GuestによるC6は成功。正式配布は未確認 |
| 3-D Git／Finalizer | C6受入済み。12箇所の同じsafe-stop分類を集約し、operation別の観測／write／replay／通知／Journal順は維持。最終Runner検証成功 | 既存の別問題候補を修正済みにしない。署名Releaseとは区別 |
| 4 Web UI／API | C9の不変draft／payload owner、C10の重複status Map除去を実装。公開interaction／adapter／stale／retry／403／動的fetchと最終Web検証成功。Mapsは権限・lifetimeが異なる既存ownerを維持 | C9／C10受け入れ済み。RETURN policy／非同期lifetime候補は別問題。実Browserのhydration／focusをNode harnessから保証しない |
| 5 横断確認 | 子チケット全21件を受け入れ。Control Planeの通常チェック、Critical DB、Map実Git／実DB、C6実VMと、Web／Runner／Protocolのローカル結果を照合 | 最終統合、Hostedでの比較、正式配布は親で追跡 |

## 作業単位と依存

- [C0](./AWOP-10-35-C0-control-plane-ci.md)は1-Aの生成物不足だけ、[C1](./AWOP-10-35-C1-runner-ci.md)の旧Scopeは1-Dの重複型検査だけだった。C1はcacheを含む同じCI準備の成果へ改訂し、新規の境界検証を行う。旧CHANGES_REQUESTEDと過去の条件・Reportは履歴へ保持し、新たな成功や全計画の判定へ読み替えない。
- [C2](./AWOP-10-35-C2-protocol-ci.md)は1-Eの局所工程整理。[AWOP-10-36](./AWOP-10-36-protocol-contract-boundaries.md)は2の登録／Finalizer分離であり、それぞれのDONEは残るフェーズを完了させない。
- C3は1-Fの成果（既存のWeb Test全体の安全網を保ちながらコンパイル準備の重複を減らせる状態）を担当する。単一compilerは手段の候補であり、診断を失ってまで採用しない。既存C0／C1のScopeと実装依存が重ならず、型／API契約の移行にも依存しない。
- 1-DのC1へ割り当てる要求は、通常CIの同一production型検査の重複を減らすこと、通常／Releaseの依存tarball cacheをRunner内で再利用しつつclean npm ci・固定Protocol成果物・鍵削除・既存Gateを維持すること、その局所挙動と削減compilerコストを記録することである。2つの旧Release宣言guardは固定Protocolの正しい公開配置へ直す。Native／Unit／Integration／未署名配布物の既存成功Evidenceと現在入力を照合する。
- 1-EのC2へ割り当てる要求は、同一Jobのtypecheck／strict Build／Unit／packの重複Compilerを整理し、全既存Test、公開exportsとValidatorの互換、Git Consumer用public prepare、Job内生成・Package確認を保持すること、および同じ最終候補で工程数・局所計測・独立レビューを記録することである。Hosted全体・CPU負荷・実Consumer再Installの比較と最終統合は0／5に残す。
- 3-Cの[C5](./AWOP-10-35-C5-runner-installed-vm-boundary.md)へ割り当てる要求は、Installed VM capabilityの発行・照合、private registry、子Process観測と停止確認を同じ所有者へ集め、既存の公開factory・安全条件・副作用順序を維持することである。型検査・対象Unit・R10 ingress Integration・独立レビューで確認する。MainのStartup／Lifetime／再接続は親の調査で既存owner維持と判断した。実Guest・正式配布は未確認とし、C5へは割り当てない。
- 3-Dの[C6](./AWOP-10-35-C6-runner-finalizer-outcome.md)へ割り当てる要求は、既存の動的な安全停止理由からresult・Journal分類・postStateを構築する同一規則を一箇所へ集め、操作順序・副作用・replay／recovery・通知を保持することである。固定分類やoperationごとの観測・catch・永続化を統合せず、型・Finalizer／Transport・Session・実Git内容binding・独立レビューで確認する。既知潜在バグの修正はこの純粋な整理へ混ぜず、最終統合は5へ残す。
- 3-Bの[C7](./AWOP-10-35-C7-control-plane-cancel-decision.md)はCancel開始Transaction内の拒否エラー変換を既存assertionへ集約する。現在の純粋判断・再認可・Transaction／terminalの責務は維持し、公開Unitと実DBのCancel／認可race／rollback・独立レビューで同値性を確認する。一般回帰は後続Control Plane変更を含む最終Snapshotで確認する。
- 3-Aの[C8](./AWOP-10-35-C8-request-plan-authorization.md)は、更新入口2箇所の同じ認可結果照合だけをprivate predicateへ集約する。読み取り側の異なるproperty順と例外処理、認可I/O・Plan状態・副作用は維持する。Task Transportとreply recoveryの既存ownerは異なる規則を持つため維持し、公開Unit・独立レビューと最終DB／全体回帰で確認する。
- 1-Dの残るRelease全体の比較計測、Hostedの依存取得・実Runner負荷、署名／公証・Release配布物の最終検証は0／5の受入へ割り当てる。C1の単独受入はこれらを代替せず、親は未完了のままとする。
- Control Planeのテスト階層はC11〜C19の責務と下表へ対応する。行数を理由にした分割や新たな汎用selectorは追加しない。
- 元計画4の[C9](./AWOP-10-35-C9-dashboard-approval-draft.md)はMap承認の入力変換を既存logicへ集約を担当する。上記の局所ACで同値性と境界を確認し、Mapsの既存責務は維持する。最終Web検証は親5でまとめる。
- 元計画4の[C10](./AWOP-10-35-C10-settings-error-status.md)はSettings APIのHTTP状態重複保存を除去を担当する。上記の局所ACで同値性と境界を確認し、Mapsの既存責務は維持する。最終Web検証は親5でまとめる。
- Source／Contract／共有設定を同時に編集する作業は直列化する。実装依存、最終検証の依存、Hosted／Releaseの外部条件を分ける。

## 受け入れ条件

- [ ] 各フェーズの成果・残作業・実装判断・証拠が上表へ対応し、全子の範囲が元計画を覆う。小さな修正のチェックだけで親を受け入れない。
- [ ] CIでは必要なコンパイル・依存取得・テスト収集を整理し、重要な安全条件を検出する検証と実行責任、選択不能時のfallbackが残る。
- [ ] Protocol／Control Plane／Runner／Webは変更理由と状態・判断・副作用の所有者を明確にし、無意味な中継や汎用化を増やさない。変更不要の箇所にも根拠を残す。
- [ ] 認可、Project、Generation、Lease／Claim、Human Gate、Cancel、再送、DB原子性、Git安全停止、公開互換性とMap Phase 1例外を維持する。
- [ ] 同じ条件の実測で効果を判定し、未測定の改善率・CPU・Hosted成功を主張しない。最終統合Snapshotの必要Gateと未確認事項が揃う。

## 検証の分担

各子の成功記録は、その記録に示すSnapshotの結果として保持する。C1の全体検証を、後続C5／C6の変更後に全体Suite・配布物まで再検証済みという意味へ読み替えない。後続の局所変更は対象検証と同値性の証拠で受け入れ、最終統合時に必要な全体回帰を一度実行する。

Unit／Integration／E2E／手動・外部の必要性を変更境界から決める。局所検証と最終統合回帰を分け、成功済みの同一Snapshotを繰り返さない。重複Testの削減は検出する不具合と実行責任を確認した後に行う。Compiler・cacheの変更は、起動工程数だけでなくクリーン出力・型診断・収集・実行と実測を確認する。

## 純粋な整理から分離した確認事項

以下は静的調査で見つかった既存の不具合候補であり、C5／C6の挙動維持を理由に修正済みとは扱わない。再現と要件確認を伴う別の修正として追跡する。

- [Runner調査](../../summaries/2026-10/22/20261022T152834Z-lifecycle-refactor-design-20261022-slot-1-attempt-01.md)：Installed CLIのdefault Finalizer配線が構成済みinstanceを参照しない経路と、UNKNOWN操作を成功確認してもJournalがUNKNOWNのまま残り次段を認可できない経路。実経路の再現は未実施。
- [Control Plane調査](../../summaries/2026-10/22/20261022T152249Z-state-refactor-design-20261022-slot-1-attempt-01.md)：local／既存Plan再送で依存Task一覧の変更を早期REPLAYが見落とす候補。既存DB Testにも停止証明・Artifact形式が現行仕様と合わない候補があり、単純なTest再登録で安全網が成立するとは判断しない。

これらの候補を純粋なRefactorへ混ぜて挙動を変えず、既存の不具合を新しい要件として固定もしない。親の最終受入では未解決事項と必要な後続作業を明示する。

## 対象外と権限

新機能・Wire変更・仕様外の安全条件の緩和、根拠のないTest削除、Releaseの安全Gate削除、開発用Coordinationの製品仕様への混入は対象外。依存pinを無断更新しない。Commit・Push・PR投稿・Merge・Deploy・署名公証・外部設定変更は実行しない。GitHubは既に承認された読み取り範囲のみ。Hosted CIを実行できないことは、無関係な局所実装を止める理由にしない。

## Web child scope allocation

C9 owns approval draft/validation/submission conversion only. C10 owns redundant GET error HTTP status storage only. Neither child owns all phase4 outcomes or implementation of every cited Web requirement. Maps existing owners, legacy/lifetime candidates and final integrated Web regression remain parent-owned.

| Child | Allocated outcome | Criterion |
| --- | --- | --- |
| C9 | One immutable draft and choice-specific conversion owner | 1 |
| C9 | Preserve reread-validation-submit order, stale rejection, payload and UI | 2 |
| C9 | Public interaction through adapter, deferred rejection and retry checks | 3 |
| C9 | Independent review, foreign changes and final regression ownership | 4 |
| C10 | Remove duplicate status storage and fallback threading | 1 |
| C10 | Dynamic fetch lookup, six/one GETs, error/DTO/mutation contracts | 2 |
| C10 | Public tests, 403/outage/default fetch boundaries, type/lint/diff | 3 |
| C10 | Independent review, foreign changes and final regression ownership | 4 |

## DB child scope allocation

Each child owns only the outcome below. The original plan1-C requires meaningful safety coverage with explicit execution responsibility; it does not assign all safety requirements to every child. No product behavior or schema change is allocated. Existing unconditional Critical remains broad fallback; no changed-file selector is introduced.

| Child | Allocated outcome and criteria | Execution dependencies |
| --- | --- | --- |
| [C11](./AWOP-10-35-C11-database-test-ownership.md) | Only reproduced Cancel fixture automation-child cleanup; criterion1 exact scopeddelete,2 unchanged six realDB cases/type/lint,3 independent evidence/foreignpreservation | Existing fixedschema/client/localPG16. No C0formalacceptance dependency. Current six realDB tests passed. |
| [C12](./AWOP-10-35-C12-receipt-waiting-test-ownership.md) | Only committed receipt replay: criterion1 equal receipt/unchanged5durable rows andTaskQueue,2 retain other old safety cases in selected owners plus targetDB/type/lint/mapping,3 review/foreignpreservation | Existing admission fixture/policy/conflict seam; no HumanGate/Generation/WAITING change needed. |
| [C13](./AWOP-10-35-C13-human-gate-test-ownership.md) | Only Gate DB ownership: criterion1 simultaneous-decision winner/history/Audit plus Browser RETURN terminal refusal and justified duplicate retirement,2 compiler/Critical/product registration,3 targetDB/type/lint/discovery/review | Existing Gate repository/Browser route/fixedschema/client. Shared compiler/CI edits serialized with C14/C15. |
| [C14](./AWOP-10-35-C14-generation-test-ownership.md) | Only Generation visibility: criterion1 equal/older/future assertCurrentGeneration in rollback-owned transaction and wrapper retirement,2 preserve existing restore test and actual priorcurrentgeneration,3 compilerroot/DB/type/lint/review | Existing production fence/restore boundary/fixedschema/client; shared compiler edits serialized. No real backup/restore operation. |
| [C15](./AWOP-10-35-C15-waiting-test-ownership.md) | Only WAITING safety ownership: criterion1 three unique crossProject/Assignee projections,2 retained Claim/Reservation and current stop-proof/worker-release boundaries in R4,3 compiler/Critical/workflow registration,4 targetDB/type/lint/mapping/review | Existing queue/admission/transport SafetyQueue owners/fixedschema/client; compiler/CI serialized. No new policy or fallback transport. |

The Coordinator owns final integrated CP check, complete Critical and affected scheduled groups after these edits and C7/C8. Unregistered legacy suites are retired only after meaningful replacements pass. Already selected safety assertions remain. Local edits and formal Jev acceptance are reported separately.

## Runner test collection allocation

[AWOP-10-35-C16](./AWOP-10-35-C16-runner-finalizer-test-collection.md) owns only originalphase1-D/3-D execution gap:criterion1exactscript-only twofoldercollection viaexistingnormal CI caller, withRelease type/build/distributionpathunchanged;2currentcompilerand19targetcases/diff/preservation;3RootnewfullUnit+affectedunsignedmetadata verification. No runtime/Recoverybugfix or newtests. Existing successful243Integration/Native inputscorrespondence remainsvalid; shippackageJSONchange requires rebundle, not native rebuild.

C16 has exactly three allocated requirements: (1) include the two existing Finalizer/Transport test directories in the existing normal CI Unit command without changing any other package field; (2) verify current compiler preparation and all19additional tests while preserving existing test bodies, Node/dependencies and Release workflow; (3) verify the resulting full Unit collection and unsigned distribution package metadata on the same final input. Criterion1,2,3 respectively cover them. It does not own whole Runner CI optimization, production Finalizer behavior, signing/notarization, Guest or hosted rollout. Release has no Unit step and receives no new one.

## Web CI diagnostic ownership allocation

C3 owns only direct invocation of the installed compiler in the existing second CI step, preserved distinct NodeNext and Bundler/JSX diagnostic programs, comparable clean-output measurements and final Web check/collection. Criteria1/2/3 cover that exact configuration/measurement/validation outcome. Originalplan1-F requires preserving UI/API/Next build; it does not require suppressing valid diagnostics or changing unrelated product imports to force one compiler program. No compiler-count improvement is claimed. UI refactors remain C9/C10, and broader hosted comparison stays parent0/5.

## Cancel DB registration allocation

[AWOP-10-35-C17](./AWOP-10-35-C17-cancel-db-test-registration.md) owns only registration of the existing verified Cancel C2 DB suite: criterion1 compiler/Critical/product lists,2 unchanged body/runtime/collector and exclusion proof,3 strict/static/diff checks plus Root final gate/review. C11 cleanup and C7 production refactor remain separate. This is originalplan1-C safety-test execution ownership; no new policy or tests are assigned.

## 2026-10-23のfixture補正と受け入れ記録

[C19](./AWOP-10-35-C19-cancel-review-fixture-cleanup.md)はCancel fixtureのProject限定cleanupを補正し、既存Cancel10件が成功した。[C20](./AWOP-10-35-C20-browser-actor-fixture-cleanup.md)はBrowser actor context fixtureのProject限定cleanupと、Task Assigneeに必要なRole／Membershipの前提・後片付けを揃え、元の4ケースと期待値を維持して既存Browser16件が成功した。Rootは実DB成功Sourceと最終登録Sourceの一致を確認し、Critical104件と他の成功済み検証を再利用した。

親はIN_PROGRESSを維持する。子の局所実装やレビューの完了だけで、Jevの正式受入や未実行の外部工程まで完了したとは扱わない。元計画の変更不要判断・実測・未確認範囲を上表と成果表で追跡する。

ローカルの採用Refactorと必要検証は完了した。最終Source `3811b827fccd90fd9c4b0722c077cd5ee7963a4f59cc1b8c27de4c4cdde066e1`、Critical104件、影響する定期59件、専用1件は必須skip0で成功。通常check、Web、Runner、Protocolと入力対応の詳細は横断成果表に記録した。親の正式DONEは、残るJev受入と未実行の外部工程を含むため保留する。

Webの既存挙動候補は[画面境界調査](../../summaries/2026-10/23/20261023T054110Z-web-ui-refactor-boundaries-20261023-slot-1-attempt-01.md)に記録した。RETURNの一律4項目必須、同一keyでのloader入替と失敗後表示、操作途中のlifetimeは別の要件確認・再現を要し、今回の純粋な整理で修正済みとはしない。

最終の正式受入済みはC1／C2／AWOP-10-36／C4／C5／C6／C7／C18／C19。その他の子と親の正式受入は保留し、低確信度の結果を受入済みへ変更していない。Rootが確認した実装・実行成功とJevの結果を区別し、詳細は成果表に保存した。

## 内部再export中継の一括除去

利用者の追加指示により、既存分割を含む内部中継33ファイル（Control Plane30／Runner2／Web1）を削除した。公開package入口と必須HTTP routeは維持し、参照元・削除済みcompiler root・Turbopack aliasを整理した。[作業記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261023T235711Z-coordinator-forwarding-removal.md)に最終Source対応と検証を記録する。

Critical104件と所有権DB9件は成功したが、追加7DBグループは変更前後とも同じ45件中24件が失敗した。既存fixture／旧API参照の不整合を今回のImport整理に含めて修正せず、必要な追跡事項として保持する。従来の局所検証完了は、この追加グループや定期DB全体の成功を意味しない。親Ticketをこの除去だけでDONEへ変更しない。
