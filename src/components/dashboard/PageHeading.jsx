const descriptions = {
  Customers: 'Manage customer accounts, contact details and order summaries.',
  Roles: 'Manage staff roles and access permissions.',
  Users: 'Manage staff accounts and review account activity.',
  Products: 'Manage companies, appliance types and model numbers.',
  Reports: 'Review sales, customer and inventory reports.',
}

function PageHeading({ activePage, title, user }) {
  const description = activePage === 'Overview' ? `Welcome back, ${user.name}.` : descriptions[activePage]

  return (
    <header className="page-heading">
      <h1>{title ?? activePage}</h1>
      {description && <p className="page-description">{description}</p>}
    </header>
  )
}

export default PageHeading
