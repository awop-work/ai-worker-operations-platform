# Backup Snapshot判定の整理

- Worker: coordinator、slot-1（読み取りレビュー）
- Outcome: local change and targeted checks completed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T08:24:01Z

## 変更

- 保存済みSnapshotの必須4列の判定規則を一つにまとめた。注入されたDB行のgetterを含む既存の読み取り順・回数を保つため、判定の実行位置は元の二箇所に残した。
- 最初の候補はgetterの挙動が変わるため採用せず、修正した候補を反映した。対象ファイルの反映後SHA-256は `e5f347301754c32ac657bcd3ab05a116c037b72a00d4e176ccbd5da85baf3e13` で、型検査とテストに用いた候補と一致した。Control Planeのsrc全体も検証用コピーと一致し、対象の差分空白検査は成功した。

## 検証

- 既存Backup単体17件と一時比較1件が変更前後とも成功。比較対象の21パターンでは、結果、エラー、各列の読み取り順が一致した。比較は採用しなかった最初の候補では差異を検出した。
- Control Plane test型検査と対象Lintが成功。専用PostgreSQL 16で既存Backup実DBテスト6件が成功し、fail／skip 0、共通TAPガードも成功した。独立レビューは改訂候補に具体的な挙動変更を報告していない。
- 詳細は[修正候補の検証](20261117T081942Z-coordinator-backup-snapshot-candidate.md)を参照する。

## 留保

- レビュー報告と対象変更の正式受入は未完了。今回の対象検証を全Critical、全体checkまたはHosted CIの成功とは扱わない。Commit、Push、公開は行っていない。
