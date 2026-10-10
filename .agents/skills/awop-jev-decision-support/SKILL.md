---
name: awop-jev-decision-support
description: Let the AWOP Coordinator delegate narrow typed semantic judgments to the local Jev decision helper without using a Worker. Use only when a supported judgment would materially reduce uncertainty; keep deterministic checks and open-ended design with the Coordinator.
---

# AWOP Jev Decision Support

Coordinator専用の補助判断としてJevを使う。WorkerへTicketを割り当てる仕組みではなく、Coordinatorが必要な時だけ同期Commandを呼び、その場でtyped resultを受け取る。

## 使う判断

次のいずれかへ狭く型付けでき、既存の決定的なRuleやEvidenceだけでは判断が自明でない場合に使う。

| Assessment | 用途 |
| --- | --- |
| `dispatch-readiness` | Ticketを今Dispatchできるかのsemantic readiness |
| `repository-ownership` | AWOPの所有Repository候補 |
| `scope-clarity` | Goal／AC／Constraint／Write Scopeの明確さ |
| `validation-level` | 追加Validationの最小レベル |
| `reasoning-effort` | Codexに必要な最小reasoning effort |
| `ticket-decomposition` | Ticketの分割・依存境界 |
| `acceptance-criteria-coverage` | 要件に対するACの不足・曖昧さ |
| `change-risk` | 変更リスクの区分 |
| `worker-report-triage` | Worker成果のAccept候補・修正・追加調査 |
| `retry-reason` | Retry理由の分類 |
| `review-requirement-violation` | PR指摘の要件・AC・不変条件違反 |
| `review-fix-necessity` | PR指摘の修正要否・Follow-up判定 |

Architecture設計、要件分解、仕様矛盾の解決、実装方針の組立てなどopen-endedな推論はCoordinator自身が行う。依存状態、Write Scope競合、Gate、権限など既存Toolingで決定的に判定できる事項をJevで上書きしない。

## 呼び出す

正式Ticketを対象に次を実行する。

```sh
npm run agents -- _jev-assess <ticket.md|ticket-id> <assessment>
```

例:

```sh
npm run agents -- _jev-assess AWOP-10-05 dispatch-readiness
npm run agents -- _jev-assess implementation-tasks/example.md repository-ownership
```

Commandは非LLMのJev decision helperから返答が来るまで同期的に待機する。Worker state、Worker queue、Ticket attemptは変更しない。

成功時はstdoutの `choice` と `confidence` を判断材料として使う。詳細は表示された `artifact=jev-assess/...` を必要な場合だけ読む。Artifactには送信した正規化State、Choice question、probabilities、usage、latencyを保存する。

`status=unavailable` の場合はJevを待ち続けたりWorkerへ代替依頼したりせず、Coordinator自身の判断で続行する。Jevのconfidenceは補助信号であり、権限・正しさ・受入を保証しない。

## Secret境界

Coordinator Codexには `TYPESAFE_API_KEY` を渡さない。Session起動元が非LLM helperへだけSecretを渡し、CoordinatorのCommandはloopback IPC経由でhelperを呼ぶ。API Key、Raw API response、Source code本文、Raw Logはassessment artifactへ保存しない。

## 評価期間の観測モード

Agent Session起動元で `AWOP_JEV_EVALUATION=1` を設定した場合、Coordinatorは対象となる判断のうち**調査済み根拠が十分にあるものを毎回Jevで評価**し、最終判断をartifactへ記録する。比較対象はTicket分割／AC／リスクの判断時、`_collect`後のReport評価、retryの原因判定、およびPRレビューコメントの要件違反・修正要否。重複した同一根拠・同一snapshotの評価は増やさない。利用可能な事例がないとき、根拠に機密情報があるとき、またはJev/helperが利用できないときは、Jevのために作業を停止したりGateを迂回したりしない。

この環境変数はJevの権限を変更せず、観測の範囲を決めるCoordinator用のフラグである。envが無い通常運用では従来通り必要時のみ呼ぶ。Jev予測と最終判断は別に保持し、**未評価例の母数やスキップ理由は後日Runtime Report・PR一覧と照合**する。観測モードでもレビューコメントやWorker Reportを丸ごと送信せず、Codexが検証した出典付きの最小要約のみ送信する。

## 根拠付き判断と結果の収集

後半7種類のassessmentは正式Ticketだけでは判断できないため、Codexが必要な要件・PR差分・Worker Report・ACを調査し、**出典付きの短い要約**をJSONに記録する。raw source code・diff・コメント・log・認証情報・個人情報を含めない。複数のassessmentで同じ根拠を使えるが、入力の正確さはCoordinatorが担保する。

例（Repository内の `implementation-tasks/runtime/jev-evidence/PR-53-123.json`）：

```json
{
  "ticket_id": "AWOP-12-05",
  "subject_ref": "awop-runner#53 comment-123 / src/foo.ts",
  "snapshot": "base=<SHA> head=<SHA>",
  "summary": "コメントの主張と、実際に確認した要件・実装上の相違点の要約",
  "candidate_decision": "REQUIRED_FIX",
  "evidence": [
    { "source": "requirements/foo.md#section", "finding": "現行仕様の要求する挙動" },
    { "source": "PR#53 head=<SHA> src/foo.ts", "finding": "差分で確認した実際の挙動" }
  ]
}
```

Formal Ticketを持たない単独PRは `ticket_id` に `PR-53` などを指定する。 `subject_ref`にコメントID／attempt、`snapshot`にbase/head SHAやreport版を必ず含め、同じIDの別実装との混同を防ぐ。

```sh
npm run agents -- _jev-assess implementation-tasks/runtime/jev-evidence/PR-53-123.json review-requirement-violation
npm run agents -- _jev-assess implementation-tasks/runtime/jev-evidence/PR-53-123.json review-fix-necessity
```

用途は次のとおり：
- Ticket分解・AC・リスクについて判断材料が必要なら `ticket-decomposition`、`acceptance-criteria-coverage`、`change-risk`
- Worker Reportの回収と実差分・AC確認後は `worker-report-triage`
- retryが必要な場合は `retry-reason`
- PRコメントの要件・差分照合後は `review-requirement-violation` と `review-fix-necessity`

**Jevは最終判断を代行しない。** Coordinatorが根拠を確認し、実際に使ったassessmentについて以下で最終choiceを別記録する。

```sh
npm run agents -- _jev-outcome jev-assess/AWOP-12-05/<artifact>.json REQUIRED_FIX
```

final-choiceは当該assessmentのcriteriaから選ぶ。Jevと一致する必要はない。artifactにはJevのchoice、confidence、usage、latency、Coordinatorの最終choice、時刻、一致・不一致が別々に保存される。決定を後から変更した場合は、古い結果を上書きせず改めて評価する。

必要がなくJevを呼ばなかった判断についてはartifactが生成されないので、評価率を解釈するときに注意する。Jev結果だけでMerge Blockerを解除したり、Human Gateや既存の決定的検証をスキップしてはいけない。
