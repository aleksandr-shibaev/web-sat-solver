export const GITHUB_REPO_URL = 'https://github.com/aleksandr-shibaev/web-sat-solver'

export const EXTERNAL_DOCS = {
  docs: { title: 'Docs', url: `${GITHUB_REPO_URL}/blob/main/docs/language-spec.md` },
  source: { title: 'Source', url: `${GITHUB_REPO_URL}` },
  license: { title: 'MIT License', url: `${GITHUB_REPO_URL}/blob/main/LICENSE` }
}

export const DEFAULT_SOURCE_CODE = `// Fibonacci sequence

v10 < 64

v9 + v8 = v10
v8 + v7 = v9
v7 + v6 = v8
v6 + v5 = v7
v5 + v4 = v6
v4 + v3 = v5
v3 + v2 = v4
v2 + v1 = v3

v1 < v2
v1 >= 0

size 8 0


/*  
    size 8 0
      numbers from -256 to 255, step 1

    size 4 3
      numbers from -16 to 15.875, step 0.125

    size + 8 2
      non-negative, from 0 to 255.75, step 0.25
*/

/* 
  In multiplication (a * b = r), 
  if the operands are unknown variables,
  they can only be non-negative: a >= 0; b >= 0;    
*/


`
