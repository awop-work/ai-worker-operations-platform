# Task実行Summary

複数Agentの実行結果と引き継ぎ事項をRepository内で共有する。Summaryは作業記録であり、要件、決定記録、チケットの内容を上書きしない。

## 保存単位

保存先は次の形式とする。

```text
implementation-tasks/summaries/<AWOP-ID>/<YYYYMMDDTHHMMSSZ>-<agent-id>.md
```

- 時刻はUTCを使う。
- `agent-id`にはAgentのTask名など、同じ実行内で一意な識別子を使う。
- 一つのAgent実行につき一つのファイルを作る。
- 同じTaskを複数Agentが担当しても、同じSummaryを共同編集しない。
- 引き渡し後のSummaryは原則変更しない。訂正や追加結果は新しい時刻のSummaryへ記録し、訂正対象を参照する。

中央のSummary一覧は置かない。各Agentが別ファイルを作ることで、並行編集時の競合を避ける。

## 作成する時点

- 担当範囲を完了してCoordinatorへ渡すとき
- 一部だけ完了し、別Agentへ引き継ぐとき
- Blockerにより作業を止めるとき
- 先に共有しないと他Taskの設計または実装へ影響するとき

状態は次のいずれかを使う。

| 状態 | 意味 |
| --- | --- |
| `completed` | 担当した範囲と検証を完了した |
| `partial` | 有効な成果があるが、担当範囲に未完了が残る |
| `blocked` | Agentだけでは解消できないBlockerがある |

`completed`はAgentの担当範囲に対する状態であり、親チケットの`DONE`を意味しない。

## 記載規則

[`_TEMPLATE.md`](./_TEMPLATE.md)を使い、次を区別して記録する。

- 実際に得られた結果
- 変更したRepository相対Path
- 実行した検証Commandと成否
- 確定事項、作業上の仮定、未確認事項
- BlockerとRisk
- 次の担当が行う具体的なAction
- Commit、Test、ADRなどのEvidence

Command出力は結果を判断できる要約だけを記載する。Secret、Credential、Token、`.env*`の値、Raw Log、完全なDiff、ローカル絶対Pathは記載しない。

## Coordinatorの確認

CoordinatorはSummaryだけで完了判定を行わず、差分、受け入れ条件、検証結果を確認する。複数のSummaryがある場合はすべて確認し、採用しなかった案や未解消事項も完了判定へ反映する。

確認には次のような検索を使える。

```sh
rg --files implementation-tasks/summaries/AWOP-01-01
rg -n '状態: `(partial|blocked)`' implementation-tasks/summaries
```
