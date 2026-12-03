# Workflow の未使用別名と中継の整理

- Task の復帰・受入、Task Plan、Runner 選択で参照のない別名と中継関数を削除した。残る参照は既存の正規の定数へ統一し、不要な型 import も削除した。
- 検証: 対象を含む TypeScript 型検査、ESLint、関連テスト188件、対象差分の `git diff --check` が成功。反映した14ファイルは検証内容と一致した。
