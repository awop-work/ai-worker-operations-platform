# refactor-decision-persistence-review-20261116 実行Summary

- Task: refactor-decision-persistence-review-20261116
- Worker: slot-1
- Attempt: 5a91f0c2-3b55-415d-8ae1-9f559afc0165
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T12:42:12.404Z

## 実行結果

Persistence の一部を読み取り専用で調査し、独立した判断軸を同じ条件にまとめている箇所を確認した。Persistence 全体は調査できていないため、以下は網羅的な一覧ではない。いずれも可読性と変更時の境界に関する提案であり、現時点で動作不具合を確認したものではない。

## 変更Path

- なし

## 検証

- ソースの読み取りと条件式の検索: 指定された persistence 配下の一部を確認。指示に従いテスト、DB アクセス、外部接続は実施していない。

## Findings

- 報告（未検証）: 観察・提案: src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:89 の map version 検証は project identity、restore generation、map kind、status、version 値の妥当性を一つの条件で扱う。同ファイル:72、:114、:145、:174、:192 にも identity と state/version をまとめた検証がある。identity、generation、状態・値の検証を順に分けると、各境界の変更時に意図を追いやすい。現在は同じ invariant error を返すため、エラーを変えず元の左から右への評価順を維持する。特に restoreGeneration の変換が投げる場合の順序を保つ。各軸を単独で不正にした場合と複数同時不正の場合の結果を検証する。
- 報告（未検証）: 観察・提案: src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:243 の readableDraftVersion は binding/repository identity と root version の一致を一つの null 判定にまとめる。関連付けと stale draft の判定を順に分けると、どの条件が表示対象から除外するか明瞭になる。いずれも null を返す現在の挙動と後続 lookup を行わない順序を保ち、identity 不一致と version 不一致を個別に検証する。
- 報告（未検証）: 観察・提案: src/control-server/persistence/remote-cancel-handoff-authority.ts:202 は review の task/execution identity と DECIDED/CANCEL 状態を同じ state conflict にまとめる。同ファイルの snapshot 検証にも同種の組み合わせがある。ロック済み行の identity 確認と状態確認を別の guard にすると、権限境界と状態遷移の前提を独立に読める。FOR UPDATE、identity 優先の評価順、既存の conflict code、後続 version 判定を維持し、各不一致と複合同時不一致を検証する。
- 報告（未検証）: 観察・提案: src/control-server/persistence/remote-cancel-handoff-authority.ts:412 は evidence ID/digest の存在と result の成功状態を一つの条件で拒否する。必要な evidence の存在確認と結果状態の確認を分けると、後続の確認済み evidence 照合の前提が明確になる。同じ conflict code とクエリ前の拒否を維持し、欠落・未成功それぞれで照合を進めないことを検証する。
- 報告（未検証）: 観察・提案: src/control-server/persistence/remote-cancel-handoff-authority.ts:449 は操作種別、結果状態、依存 operation の存在を一つの早期 return にまとめる。対象操作の選択、結果到着、依存関係の存在を順に確認すると terminal 適用条件を個別に追える。現在の順序と非対象時の無操作、後続の evidence 確認および transaction 内処理を維持し、各条件が満たされないケースと全条件成立時を検証する。
- 報告（未検証）: 除外した例: src/control-server/persistence/generation-fence.ts:88 の数値範囲検証、同ファイル:117 の Date 型確認と値検証、および project-dashboard-read-model-map-mapping.ts:281 の report 存在確認後の generation 比較は、それぞれ単一値の妥当性や安全な参照のための guard と判断し、混在軸の指摘には含めない。

## Follow-up

- Persistence 配下の未調査ファイルについて同じ基準でレビューを継続する。
