const BODY_SELECTOR = 'body main article figure#article-body-wrapper div#article-body-content-wrapper'
const ADDITIONAL_SELECTOR = 'body main section#additional-wrapper'
const RECENT_POST_DAYS = 30

const select = selector => document.querySelector(selector)

const parsePostedAt = postedAt => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(postedAt)
  if (!match) return null

  const [, year, month, day] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) return null
  return date
}

const dateToDayNumber = date => Date.UTC(
  date.getFullYear(),
  date.getMonth(),
  date.getDate(),
) / (24 * 60 * 60 * 1000)

const formatPostedAt = postedAt => {
  const date = parsePostedAt(postedAt)
  if (!date) return postedAt

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}년 ${month}월 ${day}일`
}

const getRelativePostedAt = postedAt => {
  const postedDate = parsePostedAt(postedAt)
  if (!postedDate) return ''

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const daysAgo = dateToDayNumber(today) - dateToDayNumber(postedDate)
  if (daysAgo < 0 || daysAgo > RECENT_POST_DAYS) return ''
  return daysAgo === 0 ? '오늘' : `${daysAgo}일 전`
}

const makePostDate = postedAt => {
  const relativePostedAt = getRelativePostedAt(postedAt)
  const relativeLabel = relativePostedAt
    ? ` <span aria-hidden="true">·</span> ${relativePostedAt}`
    : ''
  return `<p class="post-date">
      <time datetime="${postedAt}">${formatPostedAt(postedAt)}</time>${relativeLabel}
    </p>`
}

const getPageNumber = () => {
  const param = new URLSearchParams(location.search).get('page')
  const num = parseInt(param, 10)
  return Number.isInteger(num) && num > 0 ? num : 1
}

const fetchPosts = async page => {
  try {
    const res = await fetch(`/assets/pages/posts/pages.${page}.json`)
    if (!res.ok) return null
    return await res.json()
  } catch (e) {
    return null
  }
}

const makePostItem = post => `
<li>
  <a class="post" href="/posts/${post.seq}.html" id="post-item">
    <h3>${post.title}</h3>
    <p>${post.summary}</p>
    ${makePostDate(post.posted_at)}
  </a>
</li>`

const makePostsBlock = posts => `
<div id="posts-wrapper">
  <ul>${posts.map(makePostItem).join('')}</ul>
</div>`

const makeLoadMoreButton = page => `<button id="load-more" data-page="${page}">더보기</button>`

const renderPosts = (container, posts) => {
  if (!posts?.length) return
  container.insertAdjacentHTML('beforeend', makePostsBlock(posts))
}

const renderLoadMore = (container, page) => {
  container.innerHTML = makeLoadMoreButton(page)
}

const handleLoadMoreClick = async event => {
  if (!event.target.matches('#load-more')) return

  const button = event.target
  const current = parseInt(button.dataset.page, 10)
  const next = current + 1

  const posts = await fetchPosts(next)
  if (!posts?.length) {
    button.remove()
    return
  }

  renderPosts(select(BODY_SELECTOR), posts)
  button.dataset.page = next
}

const goBack = message => { alert(message); history.back() }

document.addEventListener('DOMContentLoaded', async () => {
  const body = select(BODY_SELECTOR)
  const additional = select(ADDITIONAL_SELECTOR)
  if (!body || !additional) return

  const page = getPageNumber()
  const posts = await fetchPosts(page)
  if (!posts) {
    goBack('페이지를 찾을 수 없습니다.')
    return
  }

  renderPosts(body, posts)
  renderLoadMore(additional, page)

  additional.addEventListener('click', handleLoadMoreClick)
})
