# test-audit-control-plane-batch-001 実行Summary

- Task: test-audit-control-plane-batch-001
- Worker: slot-1
- Attempt: 369e4af2-6189-4645-8d74-322654a909d8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:26:48.545Z

## 実行結果

静的調査で16宣言・18生成ケースを確認。暫定分類は宣言単位でA 14、U 2、B/C/D/E/F 0。Aは重要な検出境界としての暫定判断であり、全テストとの一意性照合は未完了。テスト実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的調査のみ: 対象3ファイルの全宣言、ループ展開、CI構成を閲覧。テストは契約により実行せず。全リポジトリ内代替テストとの網羅的比較およびHEAD独立照合は未実施。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:33-39 のcheckはRUN_DATABASE_INTEGRATION=0でnpm run checkを呼ぶ。package.json:44-45,51-53、tsconfig.control-plane-tests.json:78,145-146、scripts/quality/run-compiled-tests.ts:44-60,98-125により3対象はコンパイル後に通常テスト収集される。scripts/quality/database-gate-test-paths.ts:11-13,126-153の除外はintegration配下だけであり対象3ファイルは除外されない。条件付きskip宣言も対象内にない。ただしCI実行結果は未確認。実行状態と価値は別軸であり、実行されることはAを保証せず、仮に実行されない重要テストでも価値とDは重なり得る。
- 報告（未検証）: tests/api/request-impact-analysis.test.ts:36 — A（暫定） 'saved impact GET repeats the exact version read without analysis, commands or mutations': 3回GETし200、結果、no-store、所有者・世代・versionを含む読取入力、mutationなし、POSTなしを検証。公開読取契約と副作用防止。
- 報告（未検証）: tests/api/request-impact-analysis.test.ts:51 — A（暫定） 'saved impact GET exposes ${reason} without creating an operation': NOT_SAVEDとSTALEの2生成ケース。各200と理由をそのまま返しmutationなし。未保存と陳腐化の公開状態。
- 報告（未検証）: tests/api/request-impact-analysis.test.ts:58 — A（暫定） 'saved impact projection strips internal analysis references and metadata': 完了結果から内部IDとmetadataを除去し200を返す情報境界。
- 報告（未検証）: tests/api/request-impact-analysis.test.ts:63 — A（暫定） 'foreign owner, Project, absent Request and revoked authorization are private 404 before saved data read': 他所有者・他Project・不存在・権限失効の4入力で404、保存結果を読まずmutationもしない。
- 報告（未検証）: tests/api/request-impact-analysis.test.ts:72 — A（暫定） 'invalid, duplicate, missing and extra GET parameters stop before saved result read': 欠落・空・重複・余分・不正IDの5クエリを400としreadなし。
- 報告（未検証）: tests/api/request-impact-analysis.test.ts:79 — U 'Request dependency validation requires the saved read method': read欠落時の依存構成拒否を直接検証するが、private構成の保護価値とproduction wiringでの代替検出を未照合。CやBとは断定しない。
- 報告（未検証）: tests/baseline-analysis-api/baseline-draft-lifecycle.test.ts:65 — U 'normalizes an audit event to the lifecycle authorization context': 同じProjectの別contextを認可済みcontextへ正規化しprojectIdを除去することをmock repositoryへの入力で検証。参照同一性は内部詳細も含み、監査・永続化に必要な具体的保証と代替の有無は未確認。
- 報告（未検証）: tests/baseline-analysis-api/baseline-draft-lifecycle.test.ts:110 — A（暫定） 'rejects an audit event issued for another Project': 異なるProjectの監査イベントをINPUT_INVALIDで拒否しrepositoryに渡さない。Project分離。
- 報告（未検証）: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:198 — A（暫定） 'production Initial Analysis delivery emits a C25 taskless command': adapterの送信結果をprotocol parserに通し、command/operation ID、task/execution不在、bindingとscopeを確認。実ネットワークではない。
- 報告（未検証）: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:229 — A（暫定） 'Draft delivery ${withGraph ? "with graph and preserved labels" : "legacy"} is persisted once and replayed as a duplicate': graph有無の2生成ケースでACCEPTED→DUPLICATEと監査1件を検証。legacy側のみscope/operation/result不一致、保存済み不整合、例外および無効payloadを追加確認。fake repositoryでありDB原子性の証明ではない。legacyの互換性・動的参照は未調査でF判定不可。
- 報告（未検証）: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:332 — A（暫定） 'stale Runner Session messages are rejected before Draft persistence': ローテーション済みsessionを拒否しdraft未保存。
- 報告（未検証）: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:378 — A（暫定） 'C25 results complete the binding and safe-stop results revoke it': RECEIVEDでcomplete、SAFE_STOPPEDでinvalidateと安全なfailure reportを検証。
- 報告（未検証）: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:450 — A（暫定） 'Draft ingress rejects an unknown field before reading or creating records': 未知fieldをINPUT_INVALIDとしbinding/draftの読取・作成なし。enumeration回数1のassertionは内部実装の側面もある。
- 報告（未検証）: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:477 — A（暫定） 'Draft ingress classifies invalid input, scope, retry races and persistence failures': 不正options/ID、binding scope差異、既存record conflict、create競合後のduplicate/conflict/unavailable、再読失敗を同一宣言で検証。fakeによる競合分岐であり実DB競合保証は未検証。
- 報告（未検証）: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:552 — A（暫定） 'send outcomes distinguish a validated safe stop from uncertain delivery': 検証済みsafe stopと利用不能時をSAFE_STOP、例外や不正返却をUNKNOWNと区別。
- 報告（未検証）: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:569 — A（暫定） 'production delegation accepts only a connected matching persistent claim': fake client/authでconnectedかつ一致するIN_FLIGHT claimをACCEPTED、切断およびProject/Repository/Runner/binding/state不一致をSAFE_STOP。実DBや接続は未使用。
- 報告（未検証）: 仕様根拠: specのimplementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C18-baseline-analysis-api.md:17-19,34-38,46-52はProject scope、権限、stale/重複、秘密情報非露出を要求。実行数ではA 16ケース、U 2ケース。B/Eは同一入力境界・観測結果・故障を検出する具体的な代替を確認できず、D/Fも条件不足のため付与していない。
- 報告（未検証）: 基準commitは依頼に示された926772ffe2e8b13644de942190671860012db6c7。独立したHEAD照合は実行できておらず、後続変更の有無は未検証。以前の監査分類は使用していない。

## Follow-up

- 各暫定Aについて他の関連テストを同じ入力境界・観測結果・故障で照合し、重複が証明できるものだけBとする。照合結果次第でAをUへ変更する。
- U 2件のproduction wiring・監査DB保証・代替テストを調査する。legacy payloadの互換性および動的参照を調査してからFを判断する。
- 読み取り専用のgit HEAD確認が可能な環境で基準commitとの一致を確認する。
