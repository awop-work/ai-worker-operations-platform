# test-case-audit2-cp-requester-and-clarifying 実行Summary

- Task: test-case-audit2-cp-requester-and-clarifying
- Worker: slot-2
- Attempt: a8d9ae9f-42cb-480f-ad18-daf660d4a352
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:05:09.857Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認した。50宣言のうち、製品経路と故障時の影響を確認できたケースは残すと判定した。残りは代替テストまたは製品経路の照合が不足しているため未判定とした。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定コミットと一致し、作業ツリーに変更は表示されなかった。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|48|未判定|不正入力のエラー識別と偽装拒否を検査するが、製品側の利用条件と近い代替の照合が不足|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:48: エラー識別の実利用経路と代替テストの照合が必要。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|73|未判定|コマンド・結果の選択肢の受理と不正値拒否を検査するが、実際の送受信と代替の範囲を未照合|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:73: 各選択肢の製品経路と近い契約テストの照合が必要。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|278|残す|送信中に同一・変更済み操作が到着する場合、二重送信や未確定操作の誤再生を防ぐ|src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts:323: 送信成功と失敗の両方で待機結果と送信回数を検査する。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|307|残す|送信待ちの間に認可が失効すると、待機中の再送要求が古い認可でコマンドを取得し得る|src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts:337: 待機後の再認可を検査する。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|330|未判定|送信待機中の再生で準備済みIDと発行済みコマンドを維持するが、ID追加割当の製品上の影響と代替の照合が不足|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:330: ID生成器と呼出側の利用条件の確認が必要。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|360|残す|結果保存中に同一・変更済み結果、認可失効、Restore Generation変更または保存失敗が重なると、不正な再生や二重保存が起こり得る|src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:205: 待機後の各結果と保存回数を検査する。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|395|残す|保存ポートが例外を返した際は書込み成否が不明であり、再試行すると重複書込みし得る|src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:293: 例外の見かけのcodeを信用せず、失敗を記録して再保存しないことを検査する。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|419|未判定|選択したRequester Runnerへの発行とコマンド内容を検査するが、実Request経路における同等の検査を未照合|requirements/12-acceptance-scenarios.md:253; tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:419: 実Requestの送信経路と代替テストの照合が必要。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|427|未判定|CLARIFYとDRAFTで必要なVersionを区別するが、実Request経路での入力構成と代替テストの照合が不足|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:427: 製品の各コマンド生成経路と比較が必要。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|463|残す|Runner所有者がRequesterと異なる場合、送信すると承認前の依頼が他人に渡り得る|requirements/12-acceptance-scenarios.md:255; tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:463: 拒否だけでなく送信がないことを検査する。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|468|残す|選択Runnerがオフラインの際、待機理由を返さない、または別Runnerへ送ると利用者が復旧できないか依頼が漏れ得る|requirements/12-acceptance-scenarios.md:259; tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:468: 待機理由・必要操作・選択Runnerと送信なしを検査する。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|473|残す|受理済み結果の再送、同一IDの内容変更、別IDの内容変更を混同すると重複または改変結果を受理し得る|src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:205: 同一再生、重複ID、内容不一致を区別している。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|480|未判定|検証エラーの変換、元のdigest、再送、将来Generationをまとめて検査するため、各部分の代替との重複を個別に照合する必要がある|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:480; tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:514: 514行はdigestと再送の一部に近いが、エラー変換と将来Generationの代替は未確認。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|514|残す|CLARIFYとDRAFTの発行・シリアライズ後にdigest検証が壊れるとRunnerが正しいコマンドを検証できず、再送時の失効も見逃し得る|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:514; src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts:323: 両種類のpayload、parse後の整合性、再生と失効を検査する。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|544|未判定|保存済みコマンドの結果受理前にRunnerとBindingの失効を再検査するが、DRAFTを使う統合テストとの差分をCLARIFY経路まで照合する必要がある|tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:132; tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:544: 統合テストはDRAFTポートで失効中の保存なしを確認する。CLARIFYと明示DENIEDを含む代替範囲は未確定。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|609|残す|現行Generationで発行したコマンドに古いGenerationの結果が届くと、復元前の結果を受理し得る|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:609; tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:170: 統合テストのGeneration前進後の古い結果とは、コマンドと結果のGenerationの食い違い方が異なる。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|613|残す|結果を一度受理した後にRestore Generationが進むと、受理済みキャッシュを再生して復元前の結果を返し得る|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:613; tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:170: 統合テストは初回受理前のGeneration変更を扱う。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|617|残す|Clarifying保存先が未設定のとき成功扱いにすると、質問が保存されないまま結果受理済みになる|src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:293: 保存先欠落時の拒否を検査する。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|639,643|残す|現行Restore Generationの読取手段がない、または値が不正な場合に結果を受理すると、復元前の結果を排除できない|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:639; tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:643: 欠落と不正値の双方で失敗側に倒すことを検査する。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|649|未判定|転送先を示す予期しないコマンドフィールドの拒否を検査するが、実送受信でそのパーサーを通る条件と代替を未照合|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:649; requirements/12-acceptance-scenarios.md:259: パーサーの呼出経路と近い不正フィールド検査の確認が必要。
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|653|残す|保存前に確実に拒否された結果を曖昧な保存失敗と同様に固定すると、修正した結果を再提出できなくなる|src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:298: 理由ごとのエラー変換と修正後の受理を検査する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|289|残す|外部所有のTransactionにSupervisor結果保存を混ぜると、保存成否が呼出側のTransactionに依存し再試行判断が曖昧になる|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:289; src/control-server/persistence/clarifying-question-repository.ts:923: Transaction所有と注入先を区別する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|340|未判定|質問の回答方法・対象・理由を保持するが、実際の表示・回答経路と同等の代替検査を未照合|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:340; requirements/03-request-contract.md:74: 各フィールドの消費側と近いスキーマテストの比較が必要。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|369|未判定|不完全・矛盾・危険な質問の拒否を検査するが、各入力の製品到達性と代替範囲が未確認|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:369; src/control-server/persistence/clarifying-question-repository.ts:893: 個々の不正入力と代替テストの照合が必要。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|404|残す|未解決質問数が正の値または不正値のときにContract Draftへ進むと、未回答を残したまま仕様提出できる|requirements/03-request-contract.md:78; tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:404: 状態表と数値以外の入力を含むゲートを検査する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|428|残す|質問の作成・解決とRequestの状態遷移がずれると、未回答のまま進むか回答後も進めなくなる|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:428; requirements/03-request-contract.md:78: OPEN作成、Versionによる解決、ゲートとProject分離を通して検査する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|514|残す|CLARIFYING以外または古いRequest Versionへの質問追加を許すと、状態遷移済みの依頼に古い質問が混入する|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:514: 状態とVersionの両方を検査する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|568|未判定|Supervisor結果からOPEN質問を保存するが、実結果受理を経由する近いテストとの完全な重複は未照合|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:568; src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:293: 実受理経路の代替で質問内容とRequest Version更新まで確認する必要がある。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|613|残す|結果のProjectまたはRequesterが一致しない場合、書込みを許すと別の依頼へ質問を混入させ得る|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:613; src/control-server/persistence/clarifying-question-repository.ts:883: 拒否に加えて質問件数とRequest Versionが変化しないことを検査する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|673|残す|typedとlegacyの結果で状態・所有者・Version・内容が不正な場合、書込み前拒否と判断できなければ安全な再試行ができない|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:673; src/control-server/persistence/clarifying-question-repository.ts:889: 両形式の拒否と無書込み、修正後の保存を検査する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|711|残す|Transaction開始前に時計取得が失敗した場合、確実な未書込みを曖昧な失敗と扱うと同じ結果を再試行できない|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:711; src/control-server/persistence/clarifying-question-repository.ts:916: Transaction未開始と再試行後の保存を検査する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|739|残す|Supervisorと実Repositoryの境界で、書込み前失敗とTransaction中の不明な失敗を同じように再試行すると、復旧不能または二重保存になり得る|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:739; src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:298: 時計失敗だけを再試行可能とする両境界の接続を検査する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|780|残す|typedとlegacyの重複結果の扱いを取り違えると、再生の誤拒否や別内容の既存質問の誤受理が起こり得る|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:780; src/control-server/persistence/clarifying-question-repository.ts:895: 形式ごとの既存結果の照合と重複処理を検査する。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|827|残す|Transaction中に失敗した場合、部分書込みを残すか確実な未書込みと誤認すると、質問とRequest Versionが不整合になり得る|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:827; src/control-server/persistence/clarifying-question-repository.ts:922: 失敗時のロールバックと曖昧なエラーを検査する。専用DBテストは別途opt-inである。
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|864|残す|外側のTransactionに結び付けた作成で失敗を握りつぶすと、部分状態がコミットされ得る|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:864: 外側へ例外が伝わりコミットされないことを検査する。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|45|未判定|Claim前にRequesterを選ぶが、統合テストはownerKindだけであり、userIdとrunnerIdの同等検査が不足している|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:45; tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:113: 製品の呼出経路と具体的なIDを検査する代替の確認が必要。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|65|未判定|Claim後にAssigneeとそのRunnerを選ぶが、統合テストは具体的な両IDを同じ形では検査していない|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:65; tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:125: 製品のClaim後ルーティングと代替の照合が必要。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|84|未判定|ClaimなしのAssignee選択と異なるProjectを拒否するが、実呼出と近い拒否テストを未照合|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:84: Claim欠落とProject違反それぞれの実経路を確認する必要がある。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|106|未判定|複数の入力異常が重なる場合の拒否優先順位を検査するが、そのエラー区別の呼出側への影響を未確認|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:106: エラー優先順位を利用する製品経路と代替を確認する必要がある。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|127|未判定|ProposalのProjectとRequest Versionを検査するが、strictでない投影と実結果経路の代替範囲を未照合|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:127; src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:280: 実結果経路のstrict検査と同じ故障を観測する代替を確認する必要がある。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|160|未判定|許可外Repositoryを含むDraftを拒否するが、実Request結果経路での同等検査と代替を未照合|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:160; src/control-server/request/request-intake-result-ingress.ts:393: 実際のContract Draftの投影とRepository範囲の代替検査を比較する必要がある。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|196|未判定|ACTIVEなサーバーClaimとクライアント指定の矛盾を検査するが、実Claim取得からの経路と代替を未照合|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:196: Claim取得と各拒否条件の製品経路を確認する必要がある。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|358|未判定|RequestとContractの独立したVersionやIDの不一致を検査するが、実結果の各Projectionと代替の照合が不足|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:358; src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:280: 実経路が同じ独立カウンターを供給する条件を確認する必要がある。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|401|未判定|選択Contract外または不明なContractのEvidenceを検査するが、実参照Readerと近い代替を未照合|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:401: 承認後の実Evidence経路と代替検査の照合が必要。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|425|残す|契約承認前のDraftが初期解析Evidenceを参照するとき、別Project・古いGeneration・無効なMapなどを受理すると誤った根拠で契約を作成し得る|requirements/03-request-contract.md:86; src/control-server/request/request-intake-result-ingress.ts:364; src/control-server/request/request-intake-result-ingress.ts:393; tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:425: 実Request結果経路はTransaction内でVersionを作成してからstrict投影を検証する。テストの仮のContract Versionは承認済みContractの存在を意味せず、承認前のEvidence検証と対応する。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|484|未判定|Task自身ではなくTask PlanがContractを所有する投影を受理するが、永続化された実データの取得経路と代替を未照合|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:484: Task Plan経由の実Readerと同じ投影を検査する代替を確認する必要がある。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|507|未判定|strict参照やGenerationの欠落時の拒否を検査するが、各欠落が実Readerで発生する条件と代替を未照合|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:507: 実Readerの欠落表現と対象ごとの代替検査を確認する必要がある。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|532|未判定|サーバー所有Readerを通した参照解決と別Project拒否を検査するが、実Reader compositionと代替テストの照合が不足|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:532; src/control-server/request/supervisor/supervisor-proposal-validation.ts:274: 製品Readerの配線と同じ参照・Project違反を検査する代替の確認が必要。
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|632|未判定|Task Planの依存Taskを同じProjectとContractのReaderで解決するが、実Task Plan結果経路と代替を未照合|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:632: 依存Taskの実Reader配線と不正参照を観測する代替の確認が必要。

## Findings

- 報告（未検証）: 実Request結果のContract Draft経路は、Transaction内でContract Versionを作成し、その直後に参照Evidenceをstrict検証する。承認前であることを理由に425行のテストを不要とは判断できない。参照: src/control-server/request/request-intake-result-ingress.ts:387、requirements/03-request-contract.md:86。
- 報告（未検証）: 近いDB統合テストには実行条件がある。ClarifyingのDBテストはopt-in、routingのDBテストは専用DBの利用可能性によりskipされるため、存在だけで常時実行される代替とは扱えない。参照: tests/integration/awop-03-03-D0-clarifying-state-guard.test.ts:149、tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:195。
- 報告（未検証）: 今回確認した範囲では、削除可または統合後削除可と断定できる宣言はない。未判定は検査が不要という意味ではない。

## Follow-up

- 未判定の各宣言について、製品入口から対象検証までの配線と、近い代替テストの入力・assertion・実行条件を照合する。
