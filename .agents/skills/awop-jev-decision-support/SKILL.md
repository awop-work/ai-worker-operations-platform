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
