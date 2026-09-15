# AWOP-12-02: 再現可能なE2E Fixture

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) 20
- 対応AC：AC-02、AC-03、AC-05、AC-09、AC-20
- 依存：AWOP-01、AWOP-02、AWOP-05

## 目的

複数User、Project、Runner、Repositoryを同じ初期状態へ再生成できるようにする。

## 対象

- [x] User、Role、Permission、Task、GateのFixtureを作る
- [x] Local Git RemoteとDemo Repositoryを固定する
- [x] 実macOS RunnerとFake Runnerを切り替えられるようにする

## 対象外

- 本番データの利用
- Fixture専用のApplication分岐

## 受け入れ条件

- [x] 各Testが前回実行の状態へ依存しない
- [x] Project間参照を含む否定データを生成できる
- [x] FixtureのSecretをRepositoryへ保存しない

## 検証

- [x] 二回連続初期化Test
- [x] Git CommitとMap Version確認
- [x] Cleanup後の残存確認

## 実装メモ

必要な状態だけを作る小さなFixtureに分ける。実利用者のデータやCredentialは使わない。

## Coordinator分割

このTicketは物理Repository境界をまたぐため、次の子Ticketへ分割して実装する。親の受け入れ条件と合計4人日の見積もりは維持し、子Ticketの合計を親の完了Evidenceとして回収する。

| 子 | 所有Repository | 人日 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-12-02-C0](./AWOP-12-02-C0-control-plane-fixture.md) | `awop-control-plane` | 2 | AWOP-01-03、AWOP-01-11、AWOP-02-02、AWOP-02-03、AWOP-02-07、AWOP-04-01 | DONE |
| [AWOP-12-02-C1](./AWOP-12-02-C1-runner-fixture.md) | `awop-runner` | 2 | AWOP-05-02、AWOP-05-07、AWOP-05-10 | DONE |

C0はUser／Role／Permission／Project／Task／Gateの決定的なControl Plane Fixtureだけを扱い、Git／Runnerは扱わない。C1はローカルbare Git／Demo RepositoryとFake／実macOS Runnerの明示的な切替だけを扱い、外部サービスへ接続しない。親Ticketは子Ticket着手中に`IN_PROGRESS`とし、C0とC1の完了後に親のACを受入確認する。

## Coordinator受入Evidence

- C0／C1の子Ticketをそれぞれ `_accept` し、両方の実差分が各RepositoryのWrite Scope内に限定されていることを確認した。
- C0は決定的なUser／Role／Permission／Project／Task／Gate、Project越境／権限否定、二回初期化、専用 `awop_test` Cleanupを確認した。対象Unit 4/4、専用DB Integration 1/1、Control Plane test typecheck、Lint、compiled test build、`git diff --check` が成功した。
- C1は固定ローカルbare remote／Demo Repository／Commit／Map入力、Fake既定と明示macOS mode、Worktree／Runner Cleanupを確認した。対象Strict TypeScript compileとUnit／Integration 7件、`git diff --check` が成功した。外部Service／Credential／Secretは使用していない。
- 以上により親のAC-02、AC-03、AC-05、AC-09、AC-20と二回初期化・Git／Map・Cleanup検証を満たす。Runtime Repository全体回帰は各PR CIへ委譲する。
