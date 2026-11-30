# test-case-audit2-cp-request-contract-and-scope 実行Summary

- Task: test-case-audit2-cp-request-contract-and-scope
- Worker: slot-2
- Attempt: 18d271ca-8356-42d2-9b80-e9385d1229c4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T01:35:21.956Z

## 実行結果

固定HEADを確認し、55宣言のうち9宣言を残すと判断した。残る46宣言は、製品経路または近い代替テストとの照合が不足しているため未判定とした。ファイルの変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|326|残す|未解決質問があるRequestでDraftを保存すると承認前の確認が欠落する。質問解決後の保存と状態遷移も検証する|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:326、src/control-server/persistence/contract-draft/contract-draft-repository.ts:952、requirements/03-request-contract.md:78: 確認済み
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|374|残す|承認待ちDraftの差し戻しで旧Draftが現在値として残ると、古い契約案が再利用される|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:374、src/control-server/persistence/contract-draft/contract-draft-repository.ts:1197、requirements/03-request-contract.md:13: 確認済み
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|408|残す|Request Version更新後に遅延したDraftを保存すると古い内容が現在の契約案になる|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:408、src/control-server/persistence/contract-draft/contract-draft-repository.ts:983: 確認済み
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|519|未判定|Supervisor結果からDraft保存への接続が壊れると正常な契約案を保存できない。実際の入口と近い統合テストの入力・assertionの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:519、tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:461: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|580|未判定|Draft ingressがない場合の失敗と再送の扱いが壊れると保存されていない結果を成功扱いし得る。製品構成と代替ケースの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:580: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|609|未判定|不完全なDraft後の修正再送を拒否すると契約案を復旧できない。実際の再送経路と代替テストの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:609: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|646|未判定|準備段階の失敗後に安全な再試行ができない可能性がある。例外処理の製品経路と代替テストの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:646: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|679|未判定|Draft portが送出した偽装例外を誤分類すると安全でない再試行が起こり得る。到達可能性と近い例外ケースの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:679: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|697|未判定|書込み前の拒否を誤分類すると修正済み再送が止まる。トランザクション境界と代替テストの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:697: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|734|未判定|書込み前判定の後にcommitが失敗した場合、結果を誤って安全な再送対象にすると重複処理が起こり得る。製品経路と近い失敗ケースの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:734: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|754|未判定|保存結果が不明な失敗後の再試行は重複書込みにつながり得る。783行のケースとの差と製品経路の照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:754: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|783|未判定|CAS・insert・commitの結果が不明な再送で副作用を繰り返す可能性がある。754行のケースとの差と製品経路の照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:783: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|837|未判定|質問が未解決のままSupervisor結果を保存すると確認が欠落する。326行がSupervisor入口まで代替するかの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:837、tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:326: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|873|未判定|Draft insert失敗時にRequest遷移だけ残ると状態が不整合になる。実DBでの代替ケースと通常PRでの実行条件の照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:873、src/control-server/persistence/contract-draft/contract-draft-repository.ts:996: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|896|未判定|外側が所有するtransactionをSupervisor受付で使うとcommit結果を誤認し得る。製品構成と代替ケースの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:896、src/control-server/persistence/contract-draft/contract-draft-repository.ts:1276: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|919|未判定|所有transactionの注入境界が崩れるとcommit結果を誤認し得る。896行との契約上の違いと製品経路の照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:919: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|949|未判定|transaction内のDraft拒否時に先行書込みが残ると状態が不整合になる。外側の実利用と実DB代替ケースの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:949: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|1004|未判定|Draft commandまたは結果にRequest Versionが欠けると古い結果との照合ができない。入口検証と近い代替ケースの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:1004: 未判定
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|1065|未判定|不正なSupervisor内容を保存すると無効な契約案が承認候補になる。入力検証と代替ケースの照合が不足|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:1065: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|61|未判定|疎配列やaccessor付き配列の検証が崩れると不正な計画を受け入れる可能性がある。外部入力からの到達性と代替テストの照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:61: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|100|未判定|エラーの理由やmetadataが共有・変更されると呼出側へ誤った失敗情報を返し得る。製品上の観測と代替ケースの照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:100: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|128|未判定|メッセージ表の欠落や継承キーで不適切なエラーを返し得る。製品経路と近いエラー処理テストの照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:128: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|427|未判定|Contract・Plan・Taskの包含が誤ると承認外の作業を通す、または正当な作業を拒否する。638行などが正方向の包含を十分代替するか照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:427、src/control-server/task-contract/scope-inclusion.ts:955、requirements/03-request-contract.md:159: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|451|残す|通常の改行を含む承認済み文章やNext.jsの実在ルートを拒否すると正当な計画を作れず、危険なpathを通すと範囲外へ逸脱し得る|tests/unit/awop-03-06-scope-inclusion.test.ts:451、src/control-server/task-contract/scope-inclusion.ts:268、requirements/03-request-contract.md:175: 確認済み
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|467|未判定|通常の改行を含む承認済みmetadataが保存境界で拒否されると計画作成が失敗する。451行の純粋関数テストと保存経路の代替照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:467、tests/unit/awop-03-06-scope-inclusion.test.ts:451: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|486|残す|Project・Goal・禁止範囲・Plan・Taskの逸脱を見逃すと承認外の計画を実行し得る|tests/unit/awop-03-06-scope-inclusion.test.ts:486、src/control-server/task-contract/scope-inclusion.ts:792、requirements/03-request-contract.md:159: 確認済み
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|512|未判定|禁止範囲の指定形式や優先順位を誤ると禁止pathを許可し得る。各形式の製品からの到達性と代替ケースの照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:512、src/control-server/task-contract/scope-inclusion.ts:515: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|536|未判定|不正な禁止範囲を受理すると範囲外の計画を許可し得る。descriptor入力の到達性と512行の代替範囲の照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:536: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|552|未判定|Contract外のPlan・Task metadataを許可すると承認した制約と異なる計画が作られる。705行の保存境界テストとのケース別照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:552、tests/unit/awop-03-06-scope-inclusion.test.ts:705: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|581|未判定|path traversalを許可すると承認外のpathを実行範囲に含め得る。451行の拒否ケースとの正規化結果を含む照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:581、tests/unit/awop-03-06-scope-inclusion.test.ts:451: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|606|未判定|例外を投げるdescriptorで安全に拒否できないと内部情報がエラーへ出る可能性がある。外部入力からの到達性と代替ケースの照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:606: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|626|未判定|範囲外のassertionが失敗しないと呼出側が承認外作業を通し得る。assertScopeIncludedの実利用と代替ケースの照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:626: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|638|残す|承認済みVersionを使わずPlan・Task範囲を保存すると未承認の作業が作られる。Repository snapshotの保存も確認する|tests/unit/awop-03-06-scope-inclusion.test.ts:638、src/control-server/persistence/task-plan-repository-storage.ts:298、requirements/03-request-contract.md:197: 確認済み
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|669|未判定|保存時に必要なGoal・制約・非目標が欠けると承認内容を計画へ反映できない。入力契約と代替ケースの照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:669: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|705|未判定|承認Contract外のmetadataを保存すると実行計画が承認内容と食い違う。552行との保存境界の違いと他の代替ケースの照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:705、tests/unit/awop-03-06-scope-inclusion.test.ts:552: 未判定
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|740|残す|未承認VersionからTask Planを作るとRequesterの明示承認を迂回する|tests/unit/awop-03-06-scope-inclusion.test.ts:740、src/control-server/persistence/task-plan-repository-storage.ts:208、requirements/03-request-contract.md:197: 確認済み
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|760|残す|再計画時に古い承認済みVersionを使うと最新の承認内容を反映しないTaskが作られる|tests/unit/awop-03-06-scope-inclusion.test.ts:760、src/control-server/persistence/task-plan-repository-storage.ts:225、requirements/03-request-contract.md:96: 確認済み
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|793|未判定|範囲超過や不適切なProject contextを受け付けると承認範囲やProject境界を越え得る。各assertionと他の境界テストの照合が不足|tests/unit/awop-03-06-scope-inclusion.test.ts:793: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|48|未判定|再承認エラーの入力情報・優先順位・メッセージが崩れると呼出側が誤った失敗を観測し得る。製品上の利用と代替ケースの照合が不足|tests/unit/awop-03-08-reapproval.test.ts:48: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|217|残す|Goalやscopeの変更を再承認不要と誤分類すると、Requesterが承認していない内容が使われ得る|tests/unit/awop-03-08-reapproval.test.ts:217、src/control-server/request/reapproval-input.ts:322、requirements/03-request-contract.md:199: 確認済み
- CASE|tests/unit/awop-03-08-reapproval.test.ts|232|未判定|再承認待ちから旧Executionを再利用できるeventを受け付けると再計画境界が崩れる。統合テストのparser・欠落項目まで含む代替照合が不足|tests/unit/awop-03-08-reapproval.test.ts:232、requirements/03-request-contract.md:203: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|275|未判定|同一eventの再送と異なるpayloadの衝突を区別できないとWAITING履歴が重複または誤認される。297行と製品portの代替関係の照合が不足|tests/unit/awop-03-08-reapproval.test.ts:275、tests/unit/awop-03-08-reapproval.test.ts:297: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|297|未判定|保存済みWAITING eventの識別情報不一致を再送と誤認すると別の履歴を受理し得る。実DBテストと通常PRでの実行条件の照合が不足|tests/unit/awop-03-08-reapproval.test.ts:297、src/control-server/request/reapproval-default-ports.ts:155: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|324|未判定|factoryのoption正規化が壊れるとサービス構築に失敗し得る。getterを持つ設定の製品到達性と代替ケースの照合が不足|tests/unit/awop-03-08-reapproval.test.ts:324: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|343|未判定|再承認時に新Versionまたはactive TaskのWAITINGが欠落すると旧契約の上書きや作業継続が起こり得る。旧Version永続化とWAITINGを実DBテストがそれぞれ代替するか、通常PR条件を含む照合が不足|tests/unit/awop-03-08-reapproval.test.ts:343、tests/integration/awop-03-05-d1-requester-approval.test.ts:908、requirements/03-request-contract.md:191: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|389|未判定|呼出側の部分的なTask集合を信頼すると再承認待ちに入らないactive Taskが残り得る。実際のTask readerと代替ケースの照合が不足|tests/unit/awop-03-08-reapproval.test.ts:389: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|420|未判定|同一Request Versionへの並行変更が両方成功すると複数の再承認VersionやWAITINGが作られ得る。mock競合と実DB競合テストの対象・通常PR条件の照合が不足|tests/unit/awop-03-08-reapproval.test.ts:420: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|499|未判定|Requesterの承認がない旧Versionを再利用すると明示承認を迂回し得る。実装の承認検索と近い代替ケースの照合が不足|tests/unit/awop-03-08-reapproval.test.ts:499、src/control-server/request/reapproval-persistence.ts:373: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|539|未判定|保存済み最新承認Versionと異なる旧Versionを基準にすると現在の承認内容が失われ得る。499行と保存済みVersion照合の代替関係が未確認|tests/unit/awop-03-08-reapproval.test.ts:539、src/control-server/request/reapproval-persistence.ts:365: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|576|未判定|同一再承認の再送でWAITING eventが重複すると監査・待機状態が重複し得る。610行および永続portの代替範囲の照合が不足|tests/unit/awop-03-08-reapproval.test.ts:576: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|610|未判定|時刻を変えて再送した同一eventを新規扱いするとWAITING eventが重複し得る。576行および実際の再送経路との照合が不足|tests/unit/awop-03-08-reapproval.test.ts:610: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|650|未判定|識別子を指定しないAPI再送でpending Versionが再利用されないと不要なVersionやWAITINGが増える。実API経路と代替ケースの照合が不足|tests/unit/awop-03-08-reapproval.test.ts:650、src/control-server/request/reapproval-persistence.ts:464: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|694|未判定|呼出側がevent IDを変えるだけで同一再承認に別WAITINGを作れると履歴が重複する。650行と実API入口の照合が不足|tests/unit/awop-03-08-reapproval.test.ts:694: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|734|未判定|変更のないContractを再承認に回すと不要なVersionやWAITINGが生じ得る。変更判定と他テストの保存前拒否の照合が不足|tests/unit/awop-03-08-reapproval.test.ts:734、src/control-server/request/reapproval-input.ts:322: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|759|未判定|WAITING eventの衝突を重複再送として扱うと別payloadの不整合を隠す。275行と実際の永続port・transactionの照合が不足|tests/unit/awop-03-08-reapproval.test.ts:759、tests/unit/awop-03-08-reapproval.test.ts:275: 未判定

## Findings

- 報告（未検証）: 指定された固定HEADは一致した。削除可または統合後削除可と判断した宣言はない。
- 報告（未検証）: 未判定はテスト名だけで削除を推奨しないための保留であり、各行に不足する照合を記載した。特に実DBテストを代替とする判断には、対象ケースと通常PRでの実行条件の確認が必要。
- 報告（未検証）: 参照中のrequirements/は指定されたspecリポジトリのrequirements/を指す。

## Follow-up

- 未判定46宣言について、各テスト本体から製品入口・保存経路まで追跡し、近いunit・integrationテストの入力、assertion、CI実行条件を比較して判定を完了する。
