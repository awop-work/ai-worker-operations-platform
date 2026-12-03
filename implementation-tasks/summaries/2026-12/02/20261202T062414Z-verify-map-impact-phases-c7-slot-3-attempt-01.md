# verify-map-impact-phases-c7 実行Summary

- Task: verify-map-impact-phases-c7
- Worker: slot-3
- Attempt: d1aca5ed-c182-42c2-bd4a-ea71325efc9d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T06:24:14.692Z

## 実行結果

指定の4コマンドはすべて終了コード0でした。旧TSの全9遷移と4種類の変更原因は指定された期待値に一致し、Rustの対象テストは3件成功しました。一方、Rustには旧TSと同じ汎用検証関数がなく、製品の失効処理には旧関数が拒否するVERIFIED→PLANNEDの保存経路があるため、全遷移・全原因の等価性は確認できません。

## 変更Path

- なし

## 検証

- node --input-type=module -e '…旧TSの全遷移と変更原因の比較…': 成功、終了コード0。遷移9件と原因4件を評価し、すべてコマンド内の期待値に一致。
- node -e '…map_incremental_consistency::tests:: を実行…': 成功、終了コード0。3 passed、0 failed、0 ignored、161 filtered out。
- git grep -n -F TASK_IMPACT_PHASES 26d9455 -- tests/unit/awop-08-01-map-constraints.test.ts: 成功。8行目のimportと211行目の列挙を確認。
- git grep -n -F 'fn ' 81a55d6 -- crates/awop-control-plane/src/map_incremental_application_proof.rs: 成功。proof内の7関数を確認し、汎用のフェーズ遷移・変更原因検証関数は見つからなかった。

## Findings

- 報告（未検証）: 旧TSはPLANNED→PLANNED/VERIFIED、VERIFIED→VERIFIED/BASELINE、BASELINE→BASELINEを許可し、残る4遷移を拒否した。変更原因は有効なchangeSetIdを伴うCHANGE_SETのみ許可し、EVIDENCE、TASK、OTHERを拒否した。
- 報告（未検証）: 旧TSの2関数の定義を確認した。指定された旧TSのread scope内では直接呼出元は見つからず、今回の指定コマンドが直接呼び出した。scope外の呼出元は未確認。
- 報告（未検証）: Rustの通常製品では初期計画がPLANNEDを作成し、reviewがPLANNED→VERIFIED、incremental applicationがVERIFIED/BASELINE→BASELINEを保存する。証跡の変更時にはinvalidationがVERIFIED→PLANNEDに戻し、validation evidenceを消去する。この後退は旧TSの汎用関数では拒否される。
- 報告（未検証）: Rustのincremental Map更新は保存済みChange Setと現在のbaseを照合し、proofを確認して保存する。初期Baseline公開は別の製品入口であり、テスト用Map作成も存在する。Rust側で旧TSの4種類の原因を同じ入力として一括評価する入口は確認できず、個別の原因すべてについて実行時の同値性は未確認。
- 報告（未検証）: Rustの3テストはコンテンツ・証跡境界、部分解析と承認、scalar evidenceの扱いを検証するもので、全フェーズ遷移や全変更原因の比較テストではない。DBを使った保存経路の実行検証は行っていない。

## Follow-up

- VERIFIED→PLANNEDの失効時リセットを旧TSとの意図した仕様差として扱うか、要件の正本と照合してください。
- 全変更原因と保存経路の実行時比較が必要な場合は、対象範囲と専用DBを含む検証方法を別途指定してください。
