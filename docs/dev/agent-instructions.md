# Agent指示の配置と検証

開発の入口は仕様Repositoryの `npm run agents -- start` に維持する。共通Workflowは中央に一つだけ置き、Runtime固有の指示はそのSourceと一緒に管理する。

## 所有する指示

| 配置 | 内容 |
| --- | --- |
| 仕様Repositoryの[AGENTS.md](../../AGENTS.md) | 正本、所有境界、依頼Scope、Task別の読込先 |
| [.agents/coordination](../../.agents/coordination/README.md) | Coordinator／WorkerのRole、Hostとの受渡し |
| [共通Workflow](../../.agents/coordination/workflows.md) | Ticket Delivery、PR Review、Correction、通常実装の保守性・TypeScript・Next.js・React判断 |
| 各Runtime RepositoryのAGENTS.md | そのRepositoryの契約・信頼境界・検証入口 |
| awop-webのawop-web-ui Skill | Browser UIの状態・操作・API境界 |

Hostは実行先WorktreeをCWDにしながら、仕様Repository内のTicket・適用要件・Workerルール・Workflow入口を明示する。各Workerの自動Skill探索が別Git rootの中央Skillまで届くとは仮定しない。参照Pathは読み取る文書の所在を基準に解決する。

共通の全AGENTS・全Skills・全ReferencesをWorkerへ一括注入しない。個人環境へのSkill Installやリポジトリ間の手作業コピーを必須にしない。

通常実装でも関連する保守性・型・Framework判断を使う。品質評価という明示依頼を条件にせず、全面的な7観点評価と今回の変更箇所の判断を区別する。旧Skillの機能対応と実行Evidenceは[Skill検証記録](skill-validation/2026-09-12.md)を参照する。

## 正本の分担

- Ticket statusと受入条件は[Ticket規約](../../implementation-tasks/README.md)。
- 開始・Report schemaは[Worker Host](../../scripts/agents/worker-host.ts)、回収・Summary生成は[Coordination](../../scripts/agents/coordination.ts)。
- model／effortは[reasoning-routing.ts](../../scripts/agents/reasoning-routing.ts)。
- Validationの分担は[Validation Ownership](../../.agents/skills/awop-ticket-delivery/references/validation-ownership.md)。
- 実行Commandと依存Versionは各Repositoryのpackage.json／lockfile。

過去のSummaryに残る旧手順は履歴として扱い、現在の指示へ再昇格させない。Repository名や依存pinの変更はInstruction整理へ混ぜず、実際の配布・互換性条件を確認する。

## 検証するケース

| ケース | 期待する境界 |
| --- | --- |
| READMEの誤字修正 | 関連箇所の確認で完了し、Ticket全体読込や全体Buildを追加しない |
| Control Planeの認可変更 | 所有Repositoryで現在権限・永続化境界と必要な否定系を確認 |
| Webの画面操作 | Web固有Skillを使い、Server認可やDB処理をWebへ持ち込まない |
| Runnerの通知喪失 | 外部Git操作を再実行する前に実状態を確認 |
| Protocol変更 | 型・validator・VersionとConsumer互換性を確認 |
| PRレビュー | 対象Headと要件・AC・CIを照合し、コードを変更しない |
| PR指摘修正 | コメントを要件へ昇格させず、必要な変更を元PRへ返す |
| Worker retry | 既存成果を引継ぎ、_beginやSummary生成をWorkerが代行しない |
| PRまでの実装依頼 | 許可済み工程を継続し、Merge／Force Pushへ拡張しない |

`npm run check:agents` でTooling Testと指示リンクを確認し、`npm run agents -- --help` で入口を確認する。上表は行動確認のケースであり、自動Testの成功だけでLLMの全行動を検証済みとは扱わない。Live WezTermの操作は別の実機確認として記録する。

## 設計根拠

[OpenAI公式記事](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra)の、適用条件を狭くする、必要な文書だけ読む、重複・古い手順を取り除く、依頼の完了まで継続する原則を適用する。モデル専用の手順にはしない。

探索の前提は[AGENTS.md仕様](https://learn.chatgpt.com/docs/agent-configuration/agents-md)と[Skill仕様](https://learn.chatgpt.com/docs/build-skills)を参照する。常時指示の短縮を理由にAWOP固有の安全境界・検証条件を削らない。
