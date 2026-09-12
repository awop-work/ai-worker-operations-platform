# State・Effect・UIの判断

## StateとEffectを変える場合

- Stateは必要な最小のComponentへ置く。propsや既存Stateから計算できる値をEffectで複製せず、render時に導出する。編集中の下書きなど別の役割を持つStateとは区別する。
- Effectは外部システムとの同期に使い、subscription・timer・listenerには対応するcleanupを持たせる。応答順が入れ替わる場合、古い結果の適用と画面離脱後の更新を確認する。
- `useMemo`／`useCallback`は実測した問題、高価な計算、参照同一性の契約がある場合に選ぶ。一律に追加しない。
- Server／Clientを越えるpropsとClientの範囲を小さくする。UIの表示都合でServerの認可・DB処理を持ち込まない。
- 独立した非同期処理は必要に応じて並行化する。順序、排他、idempotencyが正しさに関係する処理はその制約を保つ。

## 操作と構成を変える場合

- 意味のあるHTML、label、keyboard操作、focus、代替textを利用経路に含める。権限による非表示／disabledをServer認可の代わりにしない。
- 要件に必要なloading、empty、error、disabledを区別し、処理中・失敗と復帰方法が分かるようにする。
- 表示、状態遷移、外部I/Oの役割を追える単位にする。単一用途の薄いwrapperや将来用途だけの共通化を増やさない。
- 既存の手段で満たせない要件と、複雑さ・Riskを減らす根拠がある場合だけ、新しいUI／data-fetching依存を検討する。

## 確認するもの

内部実装の形だけでなく、利用者が観測する表示・操作・状態遷移を確認する。変更に応じて応答順の逆転、失敗、再試行、画面離脱、cleanup、keyboard／focusを確認する。

対象Test、所有RepositoryのTypecheck／Lintを使い、Server／ClientやBuild境界が変わる場合はBuildも確認する。未実行の検証は理由と範囲を報告する。
