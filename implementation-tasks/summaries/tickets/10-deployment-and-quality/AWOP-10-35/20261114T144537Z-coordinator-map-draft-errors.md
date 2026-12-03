# Map Change Set Draft のエラー整理

- 対象: AWOP-10-35 のリファクタリングと、利用者が指定した独自エラーの整理。
- 変更: Draft 保存の独自エラーと発行済みエラー判定を廃止し、通常の Error と保存前の Task／Repository 不一致を表す結果に整理した。Map Version の競合と保存エラーの既存の境界応答は維持した。
- 安全条件: Task／Repository の照合は Map Version のロック・検証後、書き込み前に行う。Project 境界と失敗時の保存禁止を維持した。
- 既存テスト: 以前の Map 全体テストは Map 未同期だけで DONE を拒否しており、現行 Phase 1 要件と矛盾していた。変更前にも同じ失敗が再現したため、現行要件に合わせ、ロールバックする検証で DONE と既存 Map の保持を確認する形に更新した。
- 検証: 関連テスト17件、分離した実 DB での Map 関連4件、Task／Repository 照合変更後の実 DB 3件が成功し、必須スキップなし。型検査、対象 Lint、差分空白検査も成功。反映後の6ファイルは検証済み内容と一致した。
- 未完了: 他の独自エラーと横断検証は引き続き対象。Formal acceptance、Hosted CI、Commit、Push は実施していない。
