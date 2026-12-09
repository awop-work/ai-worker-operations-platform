# AWOP-05-10-C1 起動失敗後のLaunchAgent所有確認

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-09T01:44:31Z

## 実行結果

初回導入・手動更新の起動が失敗した場合、候補Runnerが自身のローカルソケットで `PAUSED` を応答し、そのPIDがLaunchAgentと一致したときだけ停止処理に進む。停止要求の直前にも同じPIDを照合する。所有を確認できなければ、別のジョブに停止要求を送らず、候補と保存状態を保持する。

## 変更Path

- `crates/awop-runner/src/installation/mod.rs`
- `crates/awop-runner/src/installation/update.rs`
- `crates/awop-runner/src/installation/uninstall.rs`

## 検証

- 修正前は、起動応答を失ったあと同じラベルで現れた別ジョブへの停止要求を1回観測した。修正後の合成試験2件は成功。未確認のジョブと途中でPIDが入れ替わったジョブの停止要求は各0回で、所有を確認したジョブには1回だった。
- 変更した更新失敗経路に関わる既存試験2件も成功した。停止・操作不在を確認した場合の旧版選択と、確認不能時の候補・最新stateの保持を確認した。Rust整形と差分検査は成功。
- 旧TS撤去と統合した候補tree `19a51db8961eb5cb46fd6109e990a080454d5612` は、配布元 `5375901` を入れた新しいindexへ同じパッチで再現できた。パッチのSHA-256は `4fa5d6dee48778b97e91306fce0bc230e6e26beeb9631e79d7d4d08032711cbb`。

## Findings

- 旧版の合成インストール試験で扱った所有未確認・同じラベルの競合をRustの更新経路で確認した。実際のLaunchAgentで応答消失やラベルの差し替えを起こす試験は未実施。
- 通常の開始・終了・解除では従来の判定を使う。追加の所有確認は、導入・更新で起動に失敗した後の後始末に限る。旧TS撤去の記録は [旧Node Runnerの撤去](20261209T013108Z-coordinator-retire-legacy-runner-runtime.md) を参照する。

## Follow-up

- 統合候補の必須CIと、署名済み候補の導入時に変更箇所を確認する。
